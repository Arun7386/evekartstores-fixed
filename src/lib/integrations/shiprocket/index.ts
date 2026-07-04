// src/lib/integrations/shiprocket/index.ts
import axios from 'axios'

const BASE_URL = 'https://apiv2.shiprocket.in/v1/external'

let cachedToken: string | null = null
let tokenExpiry: number = 0

// ─── Auth ────────────────────────────────────────────────────────
async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken

  const res = await axios.post(`${BASE_URL}/auth/login`, {
    email: process.env.SHIPROCKET_EMAIL,
    password: process.env.SHIPROCKET_PASSWORD,
  })

  cachedToken = res.data.token
  tokenExpiry = Date.now() + 9 * 24 * 60 * 60 * 1000 // 9 days (token valid 10 days)
  return cachedToken!
}

async function srClient() {
  const token = await getToken()
  return axios.create({
    baseURL: BASE_URL,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
}

// ─── Create Shiprocket Order ──────────────────────────────────────
export async function createShiprocketOrder(order: {
  orderId: string
  orderDate: string // YYYY-MM-DD HH:mm
  pickupLocation: string
  channel?: string
  customer: {
    name: string
    email: string
    phone: string
  }
  address: {
    line1: string
    line2?: string
    city: string
    state: string
    pincode: string
  }
  items: Array<{
    name: string
    sku: string
    units: number
    sellingPrice: number
    mrp?: number
    tax?: number
    hsnCode?: string
  }>
  paymentMethod: 'Prepaid' | 'COD'
  codAmount?: number
  weight: number  // kg
  dimensions?: { length: number; width: number; height: number }
  subTotal: number
  discount?: number
  shippingCharge?: number
}) {
  const client = await srClient()
  const payload = {
    order_id: order.orderId,
    order_date: order.orderDate,
    pickup_location: order.pickupLocation,
    channel_id: order.channel,
    billing_customer_name: order.customer.name,
    billing_last_name: '',
    billing_address: order.address.line1,
    billing_address_2: order.address.line2,
    billing_city: order.address.city,
    billing_state: order.address.state,
    billing_country: 'India',
    billing_pincode: order.address.pincode,
    billing_email: order.customer.email,
    billing_phone: order.customer.phone,
    shipping_is_billing: true,
    order_items: order.items.map(item => ({
      name: item.name,
      sku: item.sku,
      units: item.units,
      selling_price: item.sellingPrice,
      discount: 0,
      tax: item.tax ?? 0,
      hsn: item.hsnCode,
    })),
    payment_method: order.paymentMethod,
    shipping_charges: order.shippingCharge ?? 0,
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: order.discount ?? 0,
    sub_total: order.subTotal,
    length: order.dimensions?.length ?? 10,
    breadth: order.dimensions?.width ?? 10,
    height: order.dimensions?.height ?? 10,
    weight: order.weight,
  }

  const res = await client.post('/orders/create/adhoc', payload)
  return res.data
}

// ─── Auto-assign Best Courier ────────────────────────────────────
export async function assignBestCourier(shipmentId: number) {
  const client = await srClient()
  const res = await client.post('/courier/assign/awb', { shipment_id: String(shipmentId) })
  return res.data
}

// ─── Generate Manifest ───────────────────────────────────────────
export async function generateManifest(shipmentIds: number[]) {
  const client = await srClient()
  const res = await client.post('/manifests/generate', { shipment_id: shipmentIds })
  return res.data
}

// ─── Generate Shipping Label ──────────────────────────────────────
export async function generateLabel(shipmentIds: number[]) {
  const client = await srClient()
  const res = await client.post('/courier/generate/label', { shipment_id: shipmentIds })
  return res.data // contains label_url
}

// ─── Track Order ─────────────────────────────────────────────────
export async function trackOrder(awb: string) {
  const client = await srClient()
  const res = await client.get(`/courier/track/awb/${awb}`)
  return res.data
}

// ─── Get Courier Rate ─────────────────────────────────────────────
export async function checkCourierRate(params: {
  pickupPincode: string
  deliveryPincode: string
  weight: number
  cod?: boolean
  codAmount?: number
}) {
  const client = await srClient()
  const res = await client.get('/courier/serviceability/', {
    params: {
      pickup_postcode: params.pickupPincode,
      delivery_postcode: params.deliveryPincode,
      weight: params.weight,
      cod: params.cod ? 1 : 0,
      order_id: undefined,
    },
  })
  return res.data
}

// ─── Cancel Order ────────────────────────────────────────────────
export async function cancelShiprocketOrder(ids: number[]) {
  const client = await srClient()
  const res = await client.post('/orders/cancel', { ids })
  return res.data
}

// ─── Create Return / Reverse Pickup ──────────────────────────────
export async function createReturnOrder(params: {
  orderId: string
  orderDate: string
  channelId: string
  pickupCustomerName: string
  pickupAddress: string
  pickupCity: string
  pickupState: string
  pickupPincode: string
  pickupEmail: string
  pickupPhone: string
  items: Array<{ name: string; sku: string; units: number; sellingPrice: number }>
  paymentMethod: 'Prepaid'
  subTotal: number
  weight: number
}) {
  const client = await srClient()
  const res = await client.post('/orders/create/return', {
    order_id: params.orderId,
    order_date: params.orderDate,
    channel_id: params.channelId,
    pickup_customer_name: params.pickupCustomerName,
    pickup_address: params.pickupAddress,
    pickup_city: params.pickupCity,
    pickup_state: params.pickupState,
    pickup_country: 'India',
    pickup_pincode: params.pickupPincode,
    pickup_email: params.pickupEmail,
    pickup_phone: params.pickupPhone,
    shipping_customer_name: 'EveKart Stores',
    shipping_address: process.env.STORE_ADDRESS,
    shipping_city: 'Mumbai',
    shipping_country: 'India',
    shipping_pincode: '400001',
    shipping_state: 'Maharashtra',
    shipping_email: process.env.STORE_EMAIL,
    shipping_phone: process.env.STORE_PHONE,
    order_items: params.items.map(i => ({
      name: i.name, sku: i.sku, units: i.units, selling_price: i.sellingPrice,
    })),
    payment_method: params.paymentMethod,
    sub_total: params.subTotal,
    weight: params.weight,
  })
  return res.data
}
