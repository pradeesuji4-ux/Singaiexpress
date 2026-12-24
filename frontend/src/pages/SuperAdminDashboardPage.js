import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import {
  Crown, Users, ShieldCheck, Package, ShoppingCart, CreditCard,
  BarChart3, Server, ChevronRight, Phone, MessageCircle,
  CheckCircle, Truck, XCircle, Search, RefreshCw, Store, MapPin,
  Tag, Clock, Megaphone, Calculator, Receipt, AlertCircle,
  Mic, MicOff, Sparkles, LayoutGrid, Send
} from 'lucide-react'
import { AuthAlertPopup } from '../utils/authAlert'
import { compressImageFile } from '../utils/imageCompress'
import { getStoreConfigs, saveStoreConfig, formatHour12 } from '../utils/storeTiming'
import { getStoreOffers, saveStoreOffer } from '../utils/storeOffers'
import { getDeliveryAreas, saveDeliveryAreas } from '../utils/deliveryAreas'
import { getPaymentSettings, savePaymentSettings } from '../utils/paymentSettings'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, setDeliveryRadiusKm } from '../utils/singampunariRadius'

const getApiBase = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL.replace(/\/$/, '')
  const host = ['singaiexpress', 'onrender', 'com'].join('.')
  return ['https', host].join('://')
}

const MODULES = [
  { id: 'visualizer', title: '3-Store Visual Board', desc: 'All shops & products live view', icon: LayoutGrid, color: '#0284c7' },
  { id: 'orders', title: 'Order Management', desc: 'Accept, pack, dispatch & bills', icon: ShoppingCart, color: '#f59e0b' },
  { id: 'pos', title: 'Quick POS Bill', desc: 'Instant walk-in / phone bill', icon: Receipt, color: '#0ea5e9' },
  { id: 'products', title: 'Product & Bulk Price', desc: 'Add, rename, photo & bulk %', icon: Package, color: '#2563eb' },
  { id: 'timings', title: '3-Store Switch', desc: 'Open/Close & live hours', icon: Clock, color: '#10b981' },
  { id: 'offers', title: 'Offers & Banners', desc: 'Edit promos & store deals', icon: Tag, color: '#ec4899' },
  { id: 'zones', title: 'Delivery Zones', desc: 'Singampunari KM & villages', icon: MapPin, color: '#06b6d4' },
  { id: 'checkout_rules', title: 'Checkout & Fees', desc: 'Delivery fee & free limit', icon: Sparkles, color: '#f97316' },
  { id: 'payments', title: 'Payments & UPI', desc: 'UPI ID, ledger & settlements', icon: CreditCard, color: '#14b8a6' },
  { id: 'users', title: 'Users & Customers', desc: 'Create, edit, block & delete', icon: Users, color: '#8b5cf6' },
  { id: 'crm', title: 'WhatsApp CRM', desc: 'Direct customer promo blast', icon: MessageCircle, color: '#16a34a' },
  { id: 'roles', title: 'Staff & Roles', desc: 'Store admin & staff access', icon: ShieldCheck, color: '#6366f1' },
  { id: 'analytics', title: 'Sales Analytics', desc: 'Store-wise & daily revenue', icon: BarChart3, color: '#f43f5e' },
  { id: 'broadcast', title: 'Site Banner Alert', desc: 'Live ticker & support phone', icon: Megaphone, color: '#d97706' },
  { id: 'profit', title: 'Cost & Profit', desc: 'Net profit & margin sheet', icon: Calculator, color: '#059669' },
  { id: 'system', title: 'System & Health', desc: 'Server status, sound & sync', icon: Server, color: '#475569' },
]

function generateSmartProductImage(productName, storeType) {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 360
    const ctx = canvas.getContext('2d')
    const lower = productName.toLowerCase()
    let bg1 = '#1e3a8a', bg2 = '#3b82f6', emoji = '🛍️', tag = 'SHOPVERSE'
    if (storeType === 'nightbite' || /biryani|chicken|parotta|dosa|fried|noodle|burger|pizza|shawarma|roll|egg|mutton|fish|tea|coffee/.test(lower)) {
      bg1 = '#7c2d12'; bg2 = '#ea580c'; emoji = '🍲'; tag = 'NIGHTBITE FRESH'
    } else if (storeType === 'daily_needs' || /tomato|onion|potato|rice|milk|oil|dal|sugar|vegetable|fruit|banana|apple|carrot|bread|soap/.test(lower)) {
      bg1 = '#065f46'; bg2 = '#10b981'; emoji = '🥬'; tag = 'DAILY NEEDS'
    }
    if (/biryani|rice/.test(lower)) emoji = '🍛'
    else if (/chicken|mutton|meat/.test(lower)) emoji = '🍗'
    else if (/burger/.test(lower)) emoji = '🍔'
    else if (/pizza/.test(lower)) emoji = '🍕'
    else if (/tomato/.test(lower)) emoji = '🍅'
    else if (/onion/.test(lower)) emoji = '🧅'
    else if (/potato/.test(lower)) emoji = '🥔'
    else if (/milk/.test(lower)) emoji = '🥛'
    else if (/egg/.test(lower)) emoji = '🥚'
    else if (/apple|fruit/.test(lower)) emoji = '🍎'
    else if (/banana/.test(lower)) emoji = '🍌'
    else if (/watch|phone|earbud|charger/.test(lower)) emoji = '⌚'

    const grad = ctx.createLinearGradient(0, 0, 480, 360)
    grad.addColorStop(0, bg1)
    grad.addColorStop(1, bg2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 480, 360)
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.beginPath()
    ctx.arc(240, 150, 95, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = '96px serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, 240, 152)
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(0, 268, 480, 92)
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText(tag, 240, 290)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(productName.slice(0, 26), 240, 325)
    return canvas.toDataURL('image/jpeg', 0.85)
  } catch { return '' }
}


function SuperAdminDashboardPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeMod, setActiveMod] = useState('visualizer')
  const [alert, setAlert] = useState(null)

  const [isListening, setIsListening] = useState(false)
  const [voiceCommandText, setVoiceCommandText] = useState('')
  const [voiceFeedback, setVoiceFeedback] = useState('Tap Mic or type: "Ella shop product kaatu", "Total users ethana peru", or "Add product Chicken Biryani price 180 in NightBite"')
  const [voiceBusy, setVoiceBusy] = useState(false)
  const [openaiKey, setOpenaiKey] = useState(() => localStorage.getItem('sv_openai_key') || '')
  const [chatHistory, setChatHistory] = useState([{ q: 'System Ready', a: 'Ask anything about Sales, Users, Orders, Stock, or say "Add product Chicken Biryani price 180 in NightBite"' }])
  const recognitionRef = useRef(null)

  const [orderFilter, setOrderFilter] = useState('all')
  const [orderSearch, setOrderSearch] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [productStoreFilter, setProductStoreFilter] = useState('all')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [userSearch, setUserSearch] = useState('')

  const [posCustomerName, setPosCustomerName] = useState('')
  const [posCustomerPhone, setPosCustomerPhone] = useState('')
  const [posCart, setPosCart] = useState([])
  const [posSearch, setPosSearch] = useState('')

  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newIsStaff, setNewIsStaff] = useState(false)
  const [roleEmail, setRoleEmail] = useState('')
  const [roleStore, setRoleStore] = useState('standard')
  const [roleName, setRoleName] = useState('staff')

  const [timingConfigs, setTimingConfigs] = useState(() => getStoreConfigs())
  const [deliveryRadiusKm, setDeliveryRadiusKmState] = useState(() => getDeliveryRadiusKm())
  const [offerConfigs, setOfferConfigs] = useState(() => getStoreOffers())
  const [deliveryAreas, setDeliveryAreas] = useState(() => getDeliveryAreas())
  const [paySettings, setPaySettings] = useState(() => getPaymentSettings())
  const [newAreaInput, setNewAreaInput] = useState('')

  const [siteNotice, setSiteNotice] = useState(() => localStorage.getItem('sv_site_notice') || 'Fast Delivery across Singampunari & surrounding villages!')
  const [deliveryCharge, setDeliveryCharge] = useState(() => Number(localStorage.getItem('sv_delivery_charge') || 20))
  const [freeDeliveryMin, setFreeDeliveryMin] = useState(() => Number(localStorage.getItem('sv_free_delivery_min') || 199))
  const [supportPhone, setSupportPhone] = useState(() => localStorage.getItem('sv_support_phone') || '')

  const getToken = () => {
    if (userInfo?.token) return userInfo.token
    try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' }
  }
  const authHeader = { headers: { Authorization: `Bearer ${getToken()}` } }

  const pushReply = (question, answer) => {
    setVoiceFeedback(answer)
    setChatHistory(prev => [...prev.slice(-2), { q: question, a: answer }])
  }
  const speakResponse = (msg) => {
    setVoiceFeedback(msg)
  }

  const playNewOrderRingtone = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const notes = [880, 1108.73, 1318.51, 880, 1318.51]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18)
        gain.gain.setValueAtTime(0.28, ctx.currentTime + idx * 0.18)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.16)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(ctx.currentTime + idx * 0.18)
        osc.stop(ctx.currentTime + idx * 0.18 + 0.17)
      })
    } catch {}
  }

  const loadData = async (silent = false) => {
    if (!getToken()) return
    if (!silent) setLoading(true)
    try {
      const res = await axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
      setData(res.data)
      const ordersArr = res.data?.orders || []
      if (ordersArr.length > 0) {
        const latestId = Number(ordersArr[0].id || 0)
        const prevId = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
        if (prevId > 0 && latestId > prevId) {
          playNewOrderRingtone()
          setAlert({
            type: 'success',
            title: `🔔 NEW ORDER #${latestId} RECEIVED!`,
            message: `${ordersArr[0].customer_name || 'Customer'} ordered ${ordersArr[0].items || 'items'} (₹${ordersArr[0].total_price})`,
            id: Date.now(),
          })
        }
        if (latestId > prevId) localStorage.setItem('sv_last_seen_order_id', String(latestId))
      }
    } catch (err) {
      if (!silent) {
        setAlert({ type: 'error', title: 'Access Denied', message: err.response?.data?.detail || 'SuperAdmin access required.', id: Date.now() })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    const isAdminUser = Boolean(
      userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff ||
      ['pradeepsivakumar004@gmail.com', 'pradeesuji4@gmail.com'].includes(String(userInfo?.email || '').toLowerCase())
    )
    if (!isAdminUser) {
      history.replace('/home?business=standard')
      return
    }
    loadData(false)
    const poller = setInterval(() => loadData(true), 12000)
    return () => clearInterval(poller)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo, history])

  const selectModule = (id) => {
    setActiveMod(id)
    setTimeout(() => {
      document.getElementById('sa-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  const handleTimingChange = (bKey, field, val) => {
    const parsedVal = (field === 'openHour' || field === 'closeHour') ? Number(val) : val
    const updated = { ...timingConfigs[bKey], [field]: parsedVal }
    const allSaved = saveStoreConfig(bKey, updated)
    setTimingConfigs(allSaved)
    setAlert({ type: 'success', title: 'Store Timing Updated!', message: `${allSaved[bKey].name} updated live!`, id: Date.now() })
  }

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await axios.post(`${getApiBase()}/account/order-status/${orderId}/`, { status: newStatus }, authHeader)
      setAlert({ type: 'success', title: `Order #${orderId} Updated`, message: `Status changed to ${newStatus.toUpperCase()}`, id: Date.now() })
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Update Failed', message: err.response?.data?.detail || 'Could not update order.', id: Date.now() })
    }
  }

  const executeVoiceCommand = async (rawText) => {
    const cmd = String(rawText || '').trim()
    if (!cmd) return
    const lower = cmd.toLowerCase()
    setVoiceCommandText('')
    const replyAndLog = (ans) => {
      setVoiceFeedback(ans)
      if (typeof setChatHistory === 'function') {
        setChatHistory(prev => [...prev.slice(-2), { q: cmd, a: ans }])
      }
    }
    const broadcastAppUpdate = () => {
      try { window.dispatchEvent(new Event('sv_app_global_update')) } catch {}
    }

    try {
      // Ask ChatGPT AI Copilot first if an API key is configured on backend or browser
      const isDirectShortcut = lower.startsWith('add ') || lower.includes('add product') || lower.includes('podu') || lower.includes('delete') || lower.includes('open') || lower.includes('close')
      if (!isDirectShortcut || openaiKey) {
        try {
          setVoiceBusy(true)
          const liveSummary = {
            revenue: data?.summary?.total_revenue,
            total_orders: (data?.orders || []).length,
            recent_orders: (data?.orders || []).slice(0, 8).map(o => ({ id: o.id, customer: o.customer_name, items: o.items, total: o.total_price, status: o.status, store: o.business_type })),
            stores: data?.stores || [],
            products: (data?.products || []).map(p => ({ id: p.id, name: p.name, price: p.price, stock: p.stock, profit: p.profit, store: p.business_type })),
            total_users: (data?.users || []).length,
          }
          const aiRes = await axios.post(`${getApiBase()}/account/superadmin/ai-copilot/`, {
            prompt: cmd,
            context: liveSummary,
            api_key: openaiKey,
          }, authHeader)
          setVoiceBusy(false)
          if (aiRes.data && !aiRes.data.use_fallback && aiRes.data.reply) {
            let replyClean = String(aiRes.data.reply)
            const actionMatch = replyClean.match(/<ACTION>([\s\S]*?)<\/ACTION>/)
            if (actionMatch) {
              replyClean = replyClean.replace(actionMatch[0], '').trim()
              try {
                const act = JSON.parse(actionMatch[1])
                if (act.type === 'store_toggle' && act.store) {
                  handleTimingChange(act.store, 'manualOverride', act.mode || 'always_open')
                } else if (act.type === 'order_status' && act.order_id) {
                  await handleOrderStatusChange(Number(act.order_id), act.status || 'paid')
                }
              } catch {}
            }
            replyAndLog(`🤖 ChatGPT Analyst: ${replyClean}`)
            return
          }
        } catch {
          setVoiceBusy(false)
        }
      }

      // MODULE 15: CHECKOUT & DELIVERY FEES
      if (lower.includes('delivery charge') || lower.includes('delivery fee')) {
        const feeMatch = lower.match(/(\d+)/)
        if (feeMatch) {
          const fee = Number(feeMatch[1])
          setDeliveryCharge(fee)
          localStorage.setItem('sv_delivery_charge', String(fee))
          selectModule('checkout_rules')
          replyAndLog(`🚚 Delivery Charge updated globally to ₹${fee}!`)
          return
        }
      }
      if (lower.includes('free delivery')) {
        const minMatch = lower.match(/(\d+)/)
        if (minMatch) {
          const minAmt = Number(minMatch[1])
          setFreeDeliveryMin(minAmt)
          localStorage.setItem('sv_free_delivery_min', String(minAmt))
          selectModule('checkout_rules')
          replyAndLog(`🎁 Free Delivery threshold updated to orders above ₹${minAmt}!`)
          return
        }
      }

      // MODULE 4B: BULK STORE PRICE INCREASE / DISCOUNT BY %
      if ((lower.includes('increase') || lower.includes('discount') || lower.includes('decrease')) && lower.includes('%')) {
        const pctMatch = lower.match(/(\d+(?:\.\d+)?)\s*%/)
        if (pctMatch) {
          const pct = Number(pctMatch[1])
          const isDec = lower.includes('discount') || lower.includes('decrease')
          const factor = isDec ? (1 - pct / 100) : (1 + pct / 100)
          const targetStore = lower.includes('night') ? 'nightbite' : (lower.includes('daily') || lower.includes('singai')) ? 'daily_needs' : lower.includes('shopverse') ? 'standard' : 'all'
          const targets = (data?.products || []).filter(p => targetStore === 'all' || p.business_type === targetStore)
          setVoiceBusy(true)
          for (const p of targets) {
            const newPrice = Math.max(1, Math.round(Number(p.price) * factor))
            await axios.put(`${getApiBase()}/api/product-update/${p.id}/`, {
              name: p.name, description: p.description || p.name, price: newPrice, stock: Number(p.stock), business_type: p.business_type
            }, authHeader)
          }
          await loadData(true)
          selectModule('products')
          replyAndLog(`💹 Bulk ${isDec ? 'Discount' : 'Price Increase'} of ${pct}% applied to ${targets.length} item(s) in ${targetStore.toUpperCase()}!`)
          setVoiceBusy(false)
          return
        }
      }

      // MODULE 16: WHATSAPP CRM DIRECT MESSAGE TO CUSTOMER
      if (lower.startsWith('whatsapp customer ') || lower.startsWith('message customer ')) {
        const matchedUser = (data?.users || []).find(u => lower.includes(String(u.username || '').toLowerCase()))
        if (matchedUser) {
          const rawPh = String(matchedUser.phone || '').replace(/\D/g, '')
          const ph = rawPh.length === 10 ? `91${rawPh}` : rawPh
          const msg = encodeURIComponent(`Hello ${matchedUser.username}! 🎉 Special offer live today on SingaiExpress: ${siteNotice}`)
          window.open(ph ? `https://wa.me{ph}?text=${msg}` : `https://wa.me{msg}`, '_blank')
          selectModule('crm')
          replyAndLog(`💬 Opened WhatsApp promo chat with ${matchedUser.username}!`)
          return
        }
      }

      // MODULE 14: SYSTEM & HEALTH
      if (lower.includes('sync') || lower.includes('reload database') || lower.includes('refresh data')) {
        await loadData(false)
        selectModule('system')
        replyAndLog('🔄 Database synced & reloaded with latest live records!')
        return
      }
      if (lower.includes('ringtone') || lower.includes('test sound') || lower.includes('alarm')) {
        playNewOrderRingtone()
        selectModule('system')
        replyAndLog('🔔 Played new order alert ringtone!')
        return
      }
      if (lower.includes('system status') || lower.includes('server status')) {
        selectModule('system')
        replyAndLog(`🖥️ Server Connected (${getApiBase()}) · Live Auto-Sync: Active (12s) · Radius: ${deliveryRadiusKm} km`)
        return
      }

      // MODULE 3: QUICK POS BILLING (Add item, Set Bill Customer Name/Phone, Send WhatsApp, Clear)
      if (lower.startsWith('bill customer ') || lower.startsWith('pos customer ')) {
        const rest = cmd.replace(/^(?:bill|pos)\s+customer\s+/i, '').trim()
        const phMatch = rest.match(/(\d{10})/)
        const cname = rest.replace(/\d{10}/g, '').trim()
        if (cname) setPosCustomerName(cname)
        if (phMatch) setPosCustomerPhone(phMatch[1])
        selectModule('pos')
        replyAndLog(`🧾 POS Bill Customer set: ${cname || posCustomerName || 'Walk-in'} ${phMatch ? '(' + phMatch[1] + ')' : ''}`)
        return
      }
      if (lower.includes('to bill') || lower.includes('bill la') || lower.includes('pos add')) {
        const matchedProd = (data?.products || []).find(p => lower.includes(String(p.name || '').toLowerCase()))
        if (matchedProd) {
          addToPosCart(matchedProd)
          selectModule('pos')
          replyAndLog(`🧾 Added "${matchedProd.name}" (₹${Number(matchedProd.price).toFixed(0)}) to Quick POS Bill!`)
          return
        }
      }
      if (lower.includes('clear bill') || lower.includes('reset bill')) {
        setPosCart([]); setPosCustomerName(''); setPosCustomerPhone('')
        selectModule('pos')
        replyAndLog('🧹 Quick POS Bill cleared!')
        return
      }
      if (lower.includes('send pos') || lower.includes('whatsapp receipt')) {
        sendPosWhatsAppReceipt()
        selectModule('pos')
        replyAndLog('📲 Opened WhatsApp to send Quick POS Bill receipt!')
        return
      }

      // MODULE 2: WHATSAPP BILL FOR ORDER #
      if (lower.includes('whatsapp') && lower.match(/order\s*#?\s*(\d+)/)) {
        const oid = Number(lower.match(/order\s*#?\s*(\d+)/)[1])
        const ord = (data?.orders || []).find(o => Number(o.id) === oid)
        if (ord) {
          openWhatsAppBill(ord)
          selectModule('orders')
          replyAndLog(`📲 Opened WhatsApp bill for Order #${oid} (${ord.customer_name})!`)
          return
        }
      }

      // MODULE 12: GLOBAL BRAND NAME, SITE NOTICE & SUPPORT PHONE
      if (lower.includes('app name') || lower.includes('website name') || lower.includes('brand name') || lower.includes('site name')) {
        const newBrand = cmd.replace(/^(?:change|set|update)?\s*(?:app|website|brand|site)\s*name\s*(?:to|as)?\s*/i, '').replace(/mathu|panu|pannu/gi, '').trim()
        if (newBrand) {
          localStorage.setItem('sv_brand_name', newBrand)
          broadcastAppUpdate()
          replyAndLog(`🌐 App Brand Name updated globally to: "${newBrand}"!`)
          return
        }
      }
      if (lower.includes('support') || lower.includes('care number') || lower.includes('whatsapp number')) {
        const phMatch = cmd.match(/(\d{10})/)
        if (phMatch) {
          setSupportPhone(phMatch[1])
          localStorage.setItem('sv_support_phone', phMatch[1])
          broadcastAppUpdate()
          selectModule('broadcast')
          replyAndLog(`📞 Customer Support WhatsApp number updated to: ${phMatch[1]}`)
          return
        }
      }
      if (lower.startsWith('notice ') || lower.startsWith('announcement ') || lower.startsWith('banner ')) {
        const noticeText = cmd.replace(/^(?:notice|announcement|banner)\s+/i, '').trim()
        if (noticeText) {
          setSiteNotice(noticeText)
          localStorage.setItem('sv_site_notice', noticeText)
          broadcastAppUpdate()
          selectModule('broadcast')
          replyAndLog(`📢 Live banner updated across entire app: "${noticeText}"`)
          return
        }
      }

      // MODULE 10: STAFF & ROLES (Assign / Remove role)
      if ((lower.includes('remove role') || lower.includes('delete role')) && (data?.memberships || []).length > 0) {
        const matchedMem = (data?.memberships || []).find(m => lower.includes(String(m.email || '').toLowerCase()) || lower.includes(String(m.username || '').toLowerCase()))
        if (matchedMem) {
          await runAction({ action: 'remove_role', membership_id: matchedMem.id })
          selectModule('roles')
          replyAndLog(`🗑️ Removed ${matchedMem.role} role from ${matchedMem.username}!`)
          return
        }
      }
      if ((lower.includes('make ') || lower.includes('assign ')) && (lower.includes('staff') || lower.includes('manager') || lower.includes('admin'))) {
        const emailMatch = cmd.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/)
        if (emailMatch) {
          const role = lower.includes('admin') ? 'store_admin' : lower.includes('manager') ? 'manager' : 'staff'
          const bType = lower.includes('night') ? 'nightbite' : (lower.includes('daily') || lower.includes('singai')) ? 'daily_needs' : 'standard'
          await runAction({ action: 'assign_role', email: emailMatch[1], business_type: bType, role })
          selectModule('roles')
          replyAndLog(`🛡️ Assigned ${role.toUpperCase()} role to ${emailMatch[1]} in ${bType.toUpperCase()}!`)
          return
        }
      }

      // MODULE 9: USERS & CUSTOMERS (Create / Edit / Block / Unblock / Delete)
      if (lower.startsWith('create user') || lower.startsWith('add user')) {
        const emailMatch = cmd.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/)
        const namePart = cmd.replace(/^(?:create|add)\s+user\s+/i, '').replace(/email.*$/i, '').trim() || 'NewUser'
        const emailVal = emailMatch ? emailMatch[1] : `${namePart.toLowerCase().replace(/\s+/g, '')}@singai.com`
        await runAction({ action: 'create_user', username: namePart, email: emailVal, password: 'User@1234', is_staff: lower.includes('staff') })
        selectModule('users')
        replyAndLog(`👤 Created user "${namePart}" (${emailVal}) · Password: User@1234`)
        return
      }
      if (lower.startsWith('edit user ')) {
        const matchedUser = (data?.users || []).find(u => !u.is_superuser && lower.includes(String(u.username || '').toLowerCase()))
        if (matchedUser) {
          const newUName = cmd.replace(/^edit\s+user\s+/i, '').replace(new RegExp(matchedUser.username, 'i'), '').replace(/\b(?:to|as|name)\b/gi, '').trim()
          if (newUName) {
            await runAction({ action: 'edit_user', user_id: matchedUser.id, username: newUName, email: matchedUser.email })
            selectModule('users')
            replyAndLog(`✏️ Updated user "${matchedUser.username}" ➔ "${newUName}"!`)
            return
          }
        }
      }
      if ((lower.includes('block') || lower.includes('unblock') || lower.includes('delete user')) && (data?.users || []).length > 0) {
        const matchedUser = (data?.users || []).find(u => !u.is_superuser && (lower.includes(String(u.username || '').toLowerCase()) || lower.includes(String(u.email || '').toLowerCase())))
        if (matchedUser) {
          const act = lower.includes('delete') ? 'delete_user' : 'toggle_user_block'
          await runAction({ action: act, user_id: matchedUser.id })
          selectModule('users')
          replyAndLog(`✅ User "${matchedUser.username}" ${act === 'delete_user' ? 'deleted' : 'status toggled'}!`)
          return
        }
      }

      // MODULE 4: PRODUCT MANAGEMENT (Rename, Price, Stock, Delete, Add with Auto HD Image)
      if ((lower.includes('name') || lower.includes('peru') || lower.includes('rename')) && (lower.includes('to ') || lower.includes('mathu') || lower.includes('change') || lower.includes('nu '))) {
        const matchedProd = (data?.products || []).find(p => lower.includes(String(p.name || '').toLowerCase()))
        if (matchedProd) {
          const oldName = String(matchedProd.name || '')
          const regexOld = new RegExp(oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
          let newName = cmd.replace(regexOld, '').replace(/change|rename|product|name|peru|to|nu|mathu|panu|pannu|in|shop|la|irukura|athu|ipdi/gi, ' ').replace(/\s+/g, ' ').trim()
          if (newName && newName.length >= 2) {
            newName = newName.charAt(0).toUpperCase() + newName.slice(1)
            setVoiceBusy(true)
            await axios.put(`${getApiBase()}/api/product-update/${matchedProd.id}/`, {
              name: newName, description: matchedProd.description || newName, price: Number(matchedProd.price), stock: Number(matchedProd.stock), business_type: matchedProd.business_type,
            }, authHeader)
            await loadData(true); selectModule('visualizer')
            replyAndLog(`✏️ Renamed "${oldName}" ➔ "${newName}" in ${matchedProd.business_type.toUpperCase()}!`)
            setVoiceBusy(false); return
          }
        }
      }
      if ((lower.includes('price') || lower.includes('stock') || lower.includes('rate') || lower.includes('vilai')) && !lower.includes('add') && !lower.includes('podu') && !lower.includes('new')) {
        const numMatch = lower.match(/(\d+(?:\.\d+)?)/)
        const val = numMatch ? Number(numMatch[1]) : null
        const matchedProd = (data?.products || []).find(p => lower.includes(String(p.name || '').toLowerCase()))
        if (matchedProd && val !== null) {
          setVoiceBusy(true)
          const isStock = lower.includes('stock')
          await axios.put(`${getApiBase()}/api/product-update/${matchedProd.id}/`, {
            name: matchedProd.name, description: matchedProd.description || matchedProd.name, price: isStock ? Number(matchedProd.price) : val, stock: isStock ? val : Number(matchedProd.stock), business_type: matchedProd.business_type,
          }, authHeader)
          await loadData(true); selectModule('products')
          replyAndLog(`✅ Updated "${matchedProd.name}" ${isStock ? 'Stock to ' + val : 'Price to ₹' + val}!`)
          setVoiceBusy(false); return
        }
      }
      if (lower.includes('delete') || lower.includes('remove') || lower.includes('neekku') || lower.includes('thooku')) {
        if (lower.includes('village') || lower.includes('area')) {
          const areaToDel = deliveryAreas.find(a => lower.includes(a.toLowerCase()))
          if (areaToDel) { handleRemoveDeliveryArea(areaToDel); selectModule('zones'); replyAndLog(`🗑️ Removed "${areaToDel}" from delivery zones!`); return }
        }
        const matchedProd = (data?.products || []).find(p => lower.includes(String(p.name || '').toLowerCase()))
        if (matchedProd) {
          setVoiceBusy(true)
          await axios.delete(`${getApiBase()}/api/product-delete/${matchedProd.id}/`, authHeader)
          await loadData(true); selectModule('visualizer')
          replyAndLog(`🗑️ Deleted "${matchedProd.name}" from ${matchedProd.business_type.toUpperCase()}!`)
          setVoiceBusy(false); return
        }
      }
      const isAddIntent = lower.includes('add') || lower.includes('podu') || lower.includes('create') || lower.includes('new product') || lower.includes('vaikkanum') || (lower.includes('price') && /\d+/.test(lower))
      if (isAddIntent && !lower.includes('village') && !lower.includes('area')) {
        let businessType = 'standard'
        if (lower.includes('night') || lower.includes('bite')) businessType = 'nightbite'
        else if (lower.includes('daily') || lower.includes('needs') || lower.includes('singai')) businessType = 'daily_needs'

        const priceMatch = lower.match(/(?:price|rate|rs|rupees|₹|vilai)?\s*(\d+(?:\.\d+)?)/)
        const price = priceMatch ? Number(priceMatch[1]) : 99
        let cleanName = cmd
          .replace(/add product|product add|create product|new product|add panu|add pannu|podu|vaikkanum|add|intha|oru|shop|la|irukura|neeye|image|vachi|nalla|nalalatha|set|panu|pannu/gi, ' ')
          .replace(/(?:price|rate|rs|rupees|₹|vilai)\s*\d+(?:\.\d+)?/gi, ' ')
          .replace(/\d+(?:\.\d+)?\s*(?:rupees|rs)?/gi, ' ')
          .replace(/\b(?:in|to|for|la)\s+(?:nightbite|night bite|daily needs|daily|singaiexpress|shopverse|shop verse)\b/gi, ' ')
          .replace(/\b(?:nightbite|night bite|daily needs|shopverse)\b/gi, ' ')
          .replace(/\s+/g, ' ').trim()

        if (!cleanName || cleanName.length < 2) cleanName = 'Special Item'
        cleanName = cleanName.replace(/\b\w/g, l => l.toUpperCase())

        setVoiceBusy(true)
        const autoImg = generateSmartProductImage(cleanName, businessType)
        await axios.post(`${getApiBase()}/api/product-create/`, {
          name: cleanName, description: `${cleanName} - Freshly added`, price: price, business_type: businessType, stock: 25, image_data: autoImg
        }, { headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' } })
        await loadData(true); selectModule('visualizer')
        replyAndLog(`✅ Added "${cleanName}" (₹${price}) with HD image in ${businessType.toUpperCase()}!`)
        setVoiceBusy(false); return
      }

      // MODULE 2: LIVE ORDERS (Accept All, Order #, or Customer Name)
      if (lower.includes('accept all') || lower.includes('all order accept')) {
        const pending = (data?.orders || []).filter(o => String(o.status || '').toLowerCase() === 'pending')
        for (const o of pending) { await handleOrderStatusChange(o.id, 'paid') }
        selectModule('orders'); replyAndLog(`✅ Accepted all ${pending.length} pending order(s)!`); return
      }
      const orderNumMatch = lower.match(/order\s*#?\s*(\d+)/)
      if (orderNumMatch) {
        const oid = Number(orderNumMatch[1])
        if (lower.includes('reject') || lower.includes('cancel')) { await handleOrderStatusChange(oid, 'Not Accepted: Cancelled by Admin'); selectModule('orders'); replyAndLog(`❌ Order #${oid} REJECTED!`); return }
        if (lower.includes('deliver')) { await handleOrderStatusChange(oid, 'delivered'); selectModule('orders'); replyAndLog(`🎉 Order #${oid} DELIVERED!`); return }
        if (lower.includes('ship') || lower.includes('dispatch')) { await handleOrderStatusChange(oid, 'shipped'); selectModule('orders'); replyAndLog(`🚚 Order #${oid} OUT FOR DELIVERY!`); return }
        if (lower.includes('accept') || lower.includes('paid')) { await handleOrderStatusChange(oid, 'paid'); selectModule('orders'); replyAndLog(`✅ Order #${oid} ACCEPTED!`); return }
      }
      if (lower.includes('deliver') || lower.includes('accept') || lower.includes('ship')) {
        const matchedOrder = (data?.orders || []).find(o => lower.includes(String(o.customer_name || '').toLowerCase()))
        if (matchedOrder) {
          const st = lower.includes('deliver') ? 'delivered' : lower.includes('ship') ? 'shipped' : 'paid'
          await handleOrderStatusChange(matchedOrder.id, st); selectModule('orders')
          replyAndLog(`✅ Order #${matchedOrder.id} (${matchedOrder.customer_name}) updated to ${st.toUpperCase()}!`); return
        }
      }

      // MODULE 6: OFFERS & BANNERS (Headline & Subtitle)
      if ((lower.includes('subtitle') || lower.includes('offer') || lower.includes('promo')) && !lower.includes('kaatu')) {
        let targetStore = lower.includes('night') ? 'nightbite' : (lower.includes('daily') || lower.includes('singai')) ? 'daily_needs' : 'standard'
        const isSub = lower.includes('subtitle')
        const offerText = cmd.replace(/^(?:set|change)?\s*(?:offer|subtitle|promo)\s+/i, '').replace(/\b(?:in|for|la)\s+(?:nightbite|daily needs|shopverse)\b/gi, '').trim()
        if (offerText) {
          handleOfferFieldChange(targetStore, isSub ? 'subtitle' : 'title', offerText); broadcastAppUpdate(); selectModule('offers')
          replyAndLog(`🏷️ Offer ${isSub ? 'Subtitle' : 'Headline'} updated for ${targetStore.toUpperCase()}: "${offerText}"`); return
        }
      }

      // MODULE 5: 3-STORE SWITCH & OPERATING HOURS
      const hoursMatch = lower.match(/(\d{1,2})\s*(?:to|-)\s*(\d{1,2})/)
      if (hoursMatch && (lower.includes('hour') || lower.includes('time') || lower.includes('night') || lower.includes('daily') || lower.includes('shopverse'))) {
        let targetStore = lower.includes('night') ? 'nightbite' : (lower.includes('daily') || lower.includes('singai')) ? 'daily_needs' : 'standard'
        handleTimingChange(targetStore, 'openHour', Number(hoursMatch[1]))
        handleTimingChange(targetStore, 'closeHour', Number(hoursMatch[2]))
        handleTimingChange(targetStore, 'manualOverride', 'auto')
        selectModule('timings')
        replyAndLog(`⏰ Updated ${targetStore.toUpperCase()} schedule to ${hoursMatch[1]}:00 – ${hoursMatch[2]}:00!`)
        return
      }
      if (lower.includes('open') || lower.includes('close')) {
        const mode = lower.includes('close') ? 'force_closed' : 'always_open'
        const label = mode === 'force_closed' ? 'CLOSED' : 'OPEN NOW'
        if (lower.includes('night')) { handleTimingChange('nightbite', 'manualOverride', mode); broadcastAppUpdate(); selectModule('visualizer'); replyAndLog(`✅ NightBite is now ${label}`); return }
        if (lower.includes('daily') || lower.includes('singai')) { handleTimingChange('daily_needs', 'manualOverride', mode); broadcastAppUpdate(); selectModule('visualizer'); replyAndLog(`✅ Daily Needs is now ${label}`); return }
        if (lower.includes('shopverse') || lower.includes('standard')) { handleTimingChange('standard', 'manualOverride', mode); broadcastAppUpdate(); selectModule('visualizer'); replyAndLog(`✅ ShopVerse is now ${label}`); return }
        if (lower.includes('all') || lower.includes('ella')) {
          handleTimingChange('standard', 'manualOverride', mode); handleTimingChange('daily_needs', 'manualOverride', mode); handleTimingChange('nightbite', 'manualOverride', mode)
          broadcastAppUpdate(); selectModule('visualizer'); replyAndLog(`✅ All 3 stores set to ${label}!`); return
        }
      }

      // MODULE 7 & 8: DELIVERY ZONES & UPI
      const kmMatch = lower.match(/(\d+(?:\.\d+)?)\s*km/)
      if (kmMatch) {
        const saved = setDeliveryRadiusKm(kmMatch[1]); setDeliveryRadiusKmState(saved); broadcastAppUpdate(); selectModule('zones')
        replyAndLog(`📍 Delivery radius updated to ${saved} KM!`); return
      }
      if (lower.startsWith('add village ') || lower.startsWith('add area ')) {
        const area = cmd.replace(/^add\s+(?:village|area)\s+/i, '').trim()
        if (area) { setDeliveryAreas(saveDeliveryAreas([...deliveryAreas, area])); broadcastAppUpdate(); selectModule('zones'); replyAndLog(`🏘️ Added "${area}" to delivery zones!`); return }
      }
      if (lower.includes('upi')) {
        const upiMatch = cmd.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+)/)
        if (upiMatch) { setPaySettings(savePaymentSettings({ upiId: upiMatch[1] })); broadcastAppUpdate(); selectModule('payments'); replyAndLog(`💳 UPI ID updated to: ${upiMatch[1]}`); return }
      }

      // MODULES 1, 11, 13: LIVE Q&A ANSWERS & NAVIGATION ACROSS ALL 14 MODULES
      if (lower.includes('profit') || lower.includes('margin') || lower.includes('cost')) {
        const bestMarginProd = [...(data?.products || [])].sort((a, b) => Number(b.profit || 0) - Number(a.profit || 0))[0]
        selectModule('profit')
        replyAndLog(`🧮 Total Unit Margin Sum: ₹${totalProfitEst.toFixed(0)}${bestMarginProd ? ` · Top Margin Item: ${bestMarginProd.name} (+₹${Number(bestMarginProd.profit).toFixed(0)})` : ''}.`)
        return
      }
      if (lower.includes('pending') || lower.includes('active order') || lower.includes('new order')) {
        const pendingList = (data?.orders || []).filter(o => !String(o.status || '').toLowerCase().includes('deliver') && !String(o.status || '').toLowerCase().includes('cancel') && !String(o.status || '').toLowerCase().includes('not accepted'))
        selectModule('orders'); replyAndLog(`📦 Active / Pending Orders: ${pendingList.length} waiting (Total: ${(data?.orders || []).length}).`); return
      }
      if (lower.includes('low stock') || lower.includes('out of stock')) {
        const lowItems = (data?.products || []).filter(p => Number(p.stock || 0) <= 5)
        setLowStockOnly(true); selectModule('products')
        replyAndLog(lowItems.length > 0 ? `⚠️ Low Stock: ${lowItems.length} item(s) (${lowItems.map(i => i.name).join(', ')}).` : `✅ All ${(data?.products || []).length} products have good stock!`); return
      }
      if (lower.includes('revenue') || lower.includes('sales') || lower.includes('income') || lower.includes('evlo') || lower.includes('yevadu') || lower.includes('today') || lower.includes('inki')) {
        const rev = Number(data?.summary?.total_revenue ?? (data?.orders || []).reduce((a, o) => a + Number(o.total_price || 0), 0))
        selectModule('analytics'); replyAndLog(`💰 Total Revenue: ₹${rev.toLocaleString('en-IN')} across ${(data?.orders || []).length} orders.`); return
      }
      if ((lower.includes('user') || lower.includes('uses') || lower.includes('customer') || lower.includes('peru') || lower.includes('per ') || lower.includes('ganga')) && (lower.includes('ethana') || lower.includes('ethane') || lower.includes('total') || lower.includes('count') || lower.includes('how many') || lower.includes('list') || lower.includes('ganga'))) {
        const totalU = data?.users?.length || 0
        selectModule('users'); replyAndLog(`👥 Total Users: ${totalU} registered across your app.`); return
      }

      if (lower.includes('ella shop') || lower.includes('all shop') || lower.includes('all store') || lower.includes('visual') || (lower.includes('product') && lower.includes('kaatu'))) { setProductStoreFilter('all'); selectModule('visualizer'); replyAndLog('👁️ Showing 3-Store Visual Board!'); return }
      if (lower.includes('order')) { selectModule('orders'); replyAndLog('🛒 Opened Order Management'); return }
      if (lower.includes('pos') || lower.includes('bill')) { selectModule('pos'); replyAndLog('🧾 Opened Quick POS Billing'); return }
      if (lower.includes('product') || lower.includes('stock')) { selectModule('products'); replyAndLog('📦 Opened Product Management'); return }
      if (lower.includes('timing') || lower.includes('store')) { selectModule('timings'); replyAndLog('⏰ Opened 3-Store Switchboard'); return }
      if (lower.includes('offer')) { selectModule('offers'); replyAndLog('🏷️ Opened Offers & Banners'); return }
      if (lower.includes('zone') || lower.includes('village')) { selectModule('zones'); replyAndLog('📍 Opened Delivery Zones'); return }
      if (lower.includes('payment') || lower.includes('upi')) { selectModule('payments'); replyAndLog('💳 Opened Payments & UPI'); return }
      if (lower.includes('user')) { selectModule('users'); replyAndLog('👥 Opened Users & Customers'); return }
      if (lower.includes('role') || lower.includes('staff')) { selectModule('roles'); replyAndLog('🛡️ Opened Staff & Roles'); return }
      if (lower.includes('analytic') || lower.includes('report')) { selectModule('analytics'); replyAndLog('📊 Opened Sales Analytics'); return }
      if (lower.includes('system')) { selectModule('system'); replyAndLog('🖥️ Opened System Status'); return }

      replyAndLog(`All 14 modules ready! Try: "Bill customer Ramesh 9876543210", "Add Biryani to bill", "Edit user Arun to Arun Kumar", "NightBite la Shawarma price 120 add panu", or "Sync database".`)
    } catch (err) {
      setVoiceBusy(false)
      replyAndLog(`❌ Error: ${err.response?.data?.detail || err.message || 'Action failed'}`)
    }
  }

  const toggleVoiceMic = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setAlert({ type: 'info', title: 'Voice Input', message: 'Browser mic not supported here — type your command in the bar below!', id: Date.now() })
      return
    }
    if (isListening && recognitionRef.current) { recognitionRef.current.stop(); setIsListening(false); return }
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onstart = () => { setIsListening(true); setVoiceFeedback('🎙️ Listening... Speak your command now!') }
    recognition.onresult = (event) => { const transcript = event.results[0][0].transcript; setIsListening(false); executeVoiceCommand(transcript) }
    recognition.onerror = () => { setIsListening(false); setVoiceFeedback('⚠️ Could not hear clearly. Tap Mic again or type command below.') }
    recognition.onend = () => setIsListening(false)
    recognitionRef.current = recognition
    recognition.start()
  }

  const runAction = async (payload, onSuccessReset = null) => {
    try {
      const res = await axios.post(`${getApiBase()}/account/superadmin/action/`, payload, authHeader)
      setAlert({ type: 'success', title: 'Updated', message: res.data.detail, id: Date.now() })
      if (onSuccessReset) onSuccessReset()
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Action Failed', message: err.response?.data?.detail || 'Could not complete action.', id: Date.now() })
    }
  }

  const handleEditUser = (u) => {
    const editedName = window.prompt('Edit Username:', u.username)
    if (editedName === null) return
    const editedEmail = window.prompt('Edit Email:', u.email)
    if (editedEmail === null) return
    runAction({ action: 'edit_user', user_id: u.id, username: editedName, email: editedEmail })
  }

  const handleDeleteProduct = async (prodId, prodName) => {
    if (!window.confirm(`Delete "${prodName}" permanently?`)) return
    try {
      await axios.delete(`${getApiBase()}/api/product-delete/${prodId}/`, authHeader)
      setAlert({ type: 'success', title: 'Deleted', message: `${prodName} removed from store.`, id: Date.now() })
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Delete Failed', message: err.response?.data?.detail || 'Could not delete.', id: Date.now() })
    }
  }

  const handleRejectOrderWithReason = (orderId) => {
    const reason = window.prompt('Enter reason why this order cannot be accepted (shown to customer):', 'Product currently out of stock')
    if (reason === null) return
    handleOrderStatusChange(orderId, `Not Accepted: ${reason.trim() || 'Product currently out of stock'}`)
  }

  const handleDirectPhotoUpload = async (prodId, prodName, file) => {
    if (!file) return
    try {
      const { dataUrl } = await compressImageFile(file, 720, 0.8)
      if (!dataUrl || !dataUrl.startsWith('data:image')) {
        setAlert({ type: 'error', title: 'Invalid Image', message: 'Please pick a valid photo.', id: Date.now() })
        return
      }
      await axios.post(`${getApiBase()}/api/product-photo/${prodId}/`, { image_data: dataUrl }, authHeader)
      setAlert({ type: 'success', title: 'Photo Updated!', message: `Live photo updated for "${prodName}"!`, id: Date.now() })
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Upload Failed', message: err.response?.data?.detail || 'Could not upload photo.', id: Date.now() })
    }
  }

  const handleOfferFieldChange = (bType, field, value) => {
    setOfferConfigs(saveStoreOffer(bType, { ...offerConfigs[bType], [field]: value }))
  }

  const handleAddDeliveryArea = (e) => {
    e.preventDefault()
    const trimmed = newAreaInput.trim()
    if (!trimmed) return
    setDeliveryAreas(saveDeliveryAreas([...deliveryAreas, trimmed]))
    setNewAreaInput('')
    setAlert({ type: 'success', title: 'Delivery Area Added', message: `"${trimmed}" is now live!`, id: Date.now() })
  }

  const handleRemoveDeliveryArea = (areaName) => {
    if (deliveryAreas.length <= 1) {
      setAlert({ type: 'error', title: 'Cannot Remove', message: 'At least 1 delivery area is required.', id: Date.now() })
      return
    }
    setDeliveryAreas(saveDeliveryAreas(deliveryAreas.filter(a => a !== areaName)))
    setAlert({ type: 'info', title: 'Area Removed', message: `"${areaName}" removed.`, id: Date.now() })
  }

  const openWhatsAppBill = (order) => {
    const rawPhone = String(order.customer_phone || '').replace(/\D/g, '')
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone
    const text = encodeURIComponent(
      `🧾 *SingaiExpress Order Receipt #${order.id}*\nCustomer: ${order.customer_name}\nItems: ${order.items}\nTotal: ₹${Number(order.total_price || 0).toFixed(2)}\nStatus: ${String(order.status || '').toUpperCase()}\nThank you for shopping with us!`
    )
    window.open(phone ? `https://wa.me{phone}?text=${text}` : `https://wa.me{text}`, '_blank')
  }

  const addToPosCart = (prod) => {
    setPosCart(prev => {
      const existing = prev.find(i => i.id === prod.id)
      if (existing) return prev.map(i => i.id === prod.id ? { ...i, qty: i.qty + 1 } : i)
      return [...prev, { id: prod.id, name: prod.name, price: Number(prod.price || 0), qty: 1 }]
    })
  }

  const updatePosQty = (id, delta) => {
    setPosCart(prev => prev.map(i => i.id === id ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0))
  }

  const sendPosWhatsAppReceipt = () => {
    if (posCart.length === 0) return
    const total = posCart.reduce((acc, i) => acc + i.price * i.qty, 0)
    const lines = posCart.map(i => `• ${i.name} x${i.qty} = ₹${(i.price * i.qty).toFixed(0)}`).join('\n')
    const rawPhone = posCustomerPhone.replace(/\D/g, '')
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone
    const msg = encodeURIComponent(`🧾 *SingaiExpress Quick Bill*\nCustomer: ${posCustomerName || 'Walk-in Customer'}\n${lines}\n--------------------\n*Grand Total: ₹${total.toFixed(2)}*\nThank you! Visit again.`)
    window.open(phone ? `https://wa.me{phone}?text=${msg}` : `https://wa.me{msg}`, '_blank')
  }

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary mb-2" role="status" />
        <h5 className="fw-bold text-dark">Loading AI Voice + Visual SuperAdmin Control...</h5>
      </div>
    )
  }
  if (!data) return null

  const { summary = {}, daily_sales = [], stores = [], users = [], memberships = [], products = [], orders = [] } = data

  const activeOrdersCount = orders.filter(
    o => !String(o.status || '').toLowerCase().includes('deliver') && !String(o.status || '').toLowerCase().includes('cancel') && !String(o.status || '').toLowerCase().includes('not accepted')
  ).length
  const lowStockCount = products.filter(p => Number(p.stock || 0) <= 5).length

  const totalRev = Number(summary?.total_revenue ?? orders.reduce((acc, o) => acc + Number(o.total_price || 0), 0))
  const totalProfitEst = products.reduce((acc, p) => acc + Number(p.profit || 0), 0)
  const maxDailyRev = Math.max(...daily_sales.map(d => Number(d.revenue || 0)), 1)
  const maxStoreRev = Math.max(...stores.map(s => Number(s.revenue || 0)), 1)

  const filteredOrders = orders.filter(o => {
    const st = String(o.status || '').toLowerCase()
    const matchesTab =
      orderFilter === 'active' ? (!st.includes('deliver') && !st.includes('cancel') && !st.includes('not accepted')) :
      orderFilter === 'delivered' ? st.includes('deliver') :
      orderFilter === 'cancelled' ? (st.includes('cancel') || st.includes('not accepted')) : true
    const matchesQuery = !orderSearch.trim() || `#${o.id} ${o.customer_name} ${o.items} ${o.customer_phone || ''}`.toLowerCase().includes(orderSearch.toLowerCase())
    return matchesTab && matchesQuery
  })

  const filteredProducts = products.filter(p => {
    const matchesStore = productStoreFilter === 'all' || p.business_type === productStoreFilter
    const matchesText = !productSearch.trim() || `${p.name} ${p.business_type}`.toLowerCase().includes(productSearch.toLowerCase())
    const matchesStock = !lowStockOnly || Number(p.stock || 0) <= 5
    return matchesStore && matchesText && matchesStock
  })

  const filteredUsers = users.filter(u =>
    !userSearch.trim() || `${u.username} ${u.email} ${u.phone || ''}`.toLowerCase().includes(userSearch.toLowerCase())
  )

  return (
    <div className="container pb-5" style={{ maxWidth: 1080 }}>
      <style>{`
        .sa-shell { padding: 10px 10px 90px; overflow-x: hidden; background: linear-gradient(180deg, #e2e8f0 0%, #f8fafc 40%, #f1f5f9 100%); min-height: 100vh; }
        .sa-hero {
          background: radial-gradient(circle at 12% 10%, rgba(79, 70, 229, 0.38) 0%, transparent 45%),
                      radial-gradient(circle at 88% 18%, rgba(16, 185, 129, 0.22) 0%, transparent 42%),
                      linear-gradient(155deg, #040711 0%, #0b1224 55%, #131c36 100%);
          border: 1px solid rgba(148, 163, 184, 0.25);
          box-shadow: 0 24px 55px rgba(2, 6, 23, 0.5);
        }
        .sa-ai-box {
          background: linear-gradient(145deg, rgba(30, 27, 75, 0.78), rgba(15, 23, 42, 0.92));
          border: 1.5px solid rgba(129, 140, 248, 0.45);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 12px 30px rgba(30, 27, 75, 0.45);
          backdrop-filter: blur(12px);
        }
        .pos-tile {
          transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease, background 0.3s ease, border-color 0.3s ease;
          cursor: pointer;
          will-change: transform;
        }
        .pos-tile:hover {
          transform: translateY(-3px);
          box-shadow: 0 14px 28px rgba(0, 0, 0, 0.35);
        }
        .pos-tile:active {
          transform: scale(0.96);
        }
        .pos-panel {
          animation: posSlideUp 0.42s cubic-bezier(0.16, 1, 0.3, 1) both;
          box-shadow: 0 20px 45px rgba(15, 23, 42, 0.09) !important;
          border: 1px solid #e2e8f0 !important;
        }
        .sa-chip {
          transition: all 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .sa-chip:hover {
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.45), rgba(59, 130, 246, 0.35)) !important;
          border-color: #a5b4fc !important;
          transform: translateY(-1.5px);
        }
        .sa-chip:active {
          transform: scale(0.95);
        }
        .sa-bubble-in {
          animation: bubblePop 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes bubblePop {
          from { opacity: 0; transform: translateY(8px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes posSlideUp {
          from { opacity: 0; transform: translateY(16px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes micPulse {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.8); }
          70% { box-shadow: 0 0 0 14px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
      `}</style>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* MASTER COMMAND HEADER + AI VOICE ASSISTANT */}
      <div className="rounded-4 sa-hero p-3 p-md-4 mb-3" style={{ color: '#ffffff' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingRight: 48 }}>
          <div className="d-flex align-items-center gap-3">
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg, rgba(250, 204, 21, 0.25), rgba(245, 158, 11, 0.12))', color: '#facc15', display: 'grid', placeItems: 'center', border: '1px solid rgba(250, 204, 21, 0.4)' }}>
              <Crown size={25} />
            </div>
            <div>
              <h4 className="fw-bold mb-0 text-white" style={{ fontSize: 18 }}>SUPER ADMIN – AI Voice & Visual Control</h4>
              <small style={{ color: '#94a3b8' }}>Speak or Tap to control all 3 stores, orders, products & settings</small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button type="button" onClick={() => loadData(false)} className="btn btn-sm fw-bold rounded-pill px-3 d-inline-flex align-items-center gap-1" style={{ background: 'rgba(255,255,255,0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)', fontSize: 12 }}>
              <RefreshCw size={13} /> Sync
            </button>
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: '#10b981', color: '#ffffff', fontSize: 11.5 }}>● LIVE</span>
          </div>
        </div>

        {/* AI VOICE COMMAND CONSOLE BAR */}
        <div className="p-3 rounded-4 mb-3 sa-ai-box">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="small fw-bold text-info d-flex align-items-center gap-1">
              <Sparkles size={15} /> VOICE COMMAND CENTER (Tamil / English)
            </span>
            {voiceBusy && <span className="badge bg-warning text-dark">Processing...</span>}
          </div>

          <div className="d-flex gap-2 align-items-center" style={{ width: '100%' }}>
            <button
              type="button"
              onClick={toggleVoiceMic}
              style={{
                width: 42, height: 42, borderRadius: '50%', border: 'none',
                background: isListening ? '#ef4444' : '#2563eb', color: '#ffffff',
                display: 'grid', placeItems: 'center', flexShrink: 0, cursor: 'pointer',
                animation: isListening ? 'micPulse 1.3s infinite' : 'none',
              }}
              title="Tap to Speak"
            >
              {isListening ? <MicOff size={19} /> : <Mic size={19} />}
            </button>

            <form onSubmit={(e) => { e.preventDefault(); executeVoiceCommand(voiceCommandText) }} className="d-flex align-items-center gap-2" style={{ flex: 1, minWidth: 0 }}>
              <input
                type="text"
                value={voiceCommandText}
                onChange={(e) => setVoiceCommandText(e.target.value)}
                placeholder='Ask anything or give command...'
                style={{
                  flex: 1, minWidth: 0, width: '100%', height: 42, borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(15, 23, 42, 0.85)',
                  color: '#ffffff', padding: '0 12px', fontSize: 13, outline: 'none',
                }}
              />
              <button type="submit" disabled={voiceBusy} className="btn btn-primary fw-bold px-3 d-inline-flex align-items-center justify-content-center gap-1" style={{ borderRadius: 12, height: 42, flexShrink: 0 }}>
                <Send size={14} /> Run
              </button>
            </form>
          </div>

          <div className="mt-2 d-flex flex-column gap-2">
            {chatHistory.map((item, idx) => (
              <div key={idx} className="sa-bubble-in" style={{ padding: '9px 12px', borderRadius: 12, background: 'rgba(6, 11, 25, 0.85)', border: idx === chatHistory.length - 1 ? '1.5px solid rgba(52, 211, 153, 0.55)' : '1px solid rgba(148, 163, 184, 0.18)' }}>
                <div style={{ fontSize: 11, color: '#93c5fd', fontWeight: 700, marginBottom: 2 }}>🧑‍💼 You: {item.q}</div>
                <div style={{ fontSize: 13, color: '#ecfdf5', fontWeight: 700, lineHeight: 1.4 }}>{item.a}</div>
              </div>
            ))}
          </div>

          <div className="d-flex flex-wrap gap-1 mt-2">
            {[
              { label: '💰 Inki Evlo Sales?', cmd: 'Inki evlo sales' },
              { label: '👥 Total Users Ethana?', cmd: 'Total users ethana peru' },
              { label: '👁️ Ella Shop Products', cmd: 'Ella shop product kaatu' },
              { label: '📦 Pending Orders', cmd: 'Pending orders evlo' },
              { label: '🍲 + Biryani ₹180', cmd: 'Add product Chicken Biryani price 180 in NightBite' },
              { label: '🟢 Open Daily Needs', cmd: 'Daily needs open pannu' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => executeVoiceCommand(chip.cmd)}
                style={{
                  border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)',
                  color: '#e2e8f0', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 LIVE KPI CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 16 }}>
          <div onClick={() => selectModule('payments')} className="pos-tile" style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#a7f3d0', fontWeight: 700 }}>TOTAL REVENUE</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#34d399', marginTop: 2 }}>₹{totalRev.toLocaleString('en-IN')}</div>
            <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>Tap for ledger & UPI</div>
          </div>

          <div onClick={() => selectModule('orders')} className="pos-tile" style={{ background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.48)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#fde68a', fontWeight: 700 }}>ACTIVE ORDERS</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#fbbf24', marginTop: 2 }}>
              {activeOrdersCount} <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>/ {orders.length} total</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#fde68a' }}>Tap to dispatch orders</div>
          </div>

          <div onClick={() => selectModule('visualizer')} className="pos-tile" style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#bfdbfe', fontWeight: 700 }}>3-STORE VISUALIZER</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#60a5fa', marginTop: 2 }}>
              {products.length} <span style={{ fontSize: 11.5, fontWeight: 700, color: lowStockCount > 0 ? '#fca5a5' : '#cbd5e1' }}>items ({lowStockCount} low)</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>See all 3 shops side-by-side</div>
          </div>

          <div onClick={() => selectModule('users')} className="pos-tile" style={{ background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.4)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#e9d5ff', fontWeight: 700 }}>USERS & STAFF</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#c084fc', marginTop: 2 }}>{users.length} users</div>
            <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>Tap to manage accounts</div>
          </div>
        </div>

        {/* ALL 14 CONTROL MODULE TILES */}
        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: 0.7, marginBottom: 8 }}>
          ALL WEBSITE CONTROL MODULES ({MODULES.length}) — TAP OR USE VOICE
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {MODULES.map(m => {
            const Icon = m.icon
            const isSelected = activeMod === m.id
            return (
              <div
                key={m.id}
                onClick={() => selectModule(m.id)}
                role="button"
                tabIndex={0}
                className="pos-tile d-flex align-items-center justify-content-between p-2 p-md-3 rounded-3"
                style={{
                  background: isSelected ? m.color : 'rgba(255,255,255,0.06)',
                  border: isSelected ? '1.5px solid #ffffff' : '1px solid rgba(255,255,255,0.1)',
                  color: '#ffffff',
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <div className="d-flex align-items-center gap-2" style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 10,
                    background: isSelected ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.09)',
                    color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0
                  }}>
                    <Icon size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong className="d-block text-truncate" style={{ fontSize: 12.5, color: '#ffffff' }}>{m.title}</strong>
                    <small className="d-block text-truncate" style={{ fontSize: 10.5, color: isSelected ? '#ffffff' : '#94a3b8' }}>{m.desc}</small>
                  </div>
                </div>
                <ChevronRight size={15} style={{ color: '#ffffff', opacity: isSelected ? 1 : 0.5, flexShrink: 0 }} />
              </div>
            )
          })}
        </div>
      </div>

      <div id="sa-workspace" />
      <div key={activeMod} className="pos-panel bg-white rounded-4 border shadow-sm p-3 p-md-4">

        {/* 0. 3-STORE LIVE VISUALIZER BOARD */}
        {activeMod === 'visualizer' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0 text-dark">👁️ 3-Store Live Visual Command Board</h5>
                <small className="text-muted">Live visual overview of all 3 shops, open/close status, and every product card</small>
              </div>
              <Link to="/new-product/" className="btn btn-sm btn-success fw-bold px-3">+ Add New Product</Link>
            </div>

            <div className="row g-3">
              {[
                { key: 'standard', title: 'ShopVerse (24x7)', badgeBg: '#2563eb' },
                { key: 'daily_needs', title: 'SingaiExpress Daily Needs', badgeBg: '#059669' },
                { key: 'nightbite', title: 'NightBite Cravings', badgeBg: '#ea580c' },
              ].map(store => {
                const storeProds = products.filter(p => p.business_type === store.key)
                const cfg = timingConfigs[store.key] || {}
                const isClosed = cfg.manualOverride === 'force_closed'
                return (
                  <div key={store.key} className="col-12 col-md-4">
                    <div className="rounded-4 border p-3 h-100" style={{ background: '#f8fafc' }}>
                      <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                        <div>
                          <span className="badge mb-1" style={{ background: store.badgeBg }}>{store.title}</span>
                          <div className="small fw-bold text-dark">{storeProds.length} Products</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTimingChange(store.key, 'manualOverride', isClosed ? 'always_open' : 'force_closed')}
                          className={`btn btn-sm fw-bold rounded-pill ${isClosed ? 'btn-danger' : 'btn-success'}`}
                          style={{ fontSize: 11 }}
                        >
                          {isClosed ? 'CLOSED (Tap Open)' : '● OPEN'}
                        </button>
                      </div>

                      {storeProds.length === 0 ? (
                        <div className="text-center text-muted small py-4">No products yet in {store.title}.<br />Use Voice to add one!</div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
                          {storeProds.map(p => (
                            <div key={p.id} className="bg-white rounded-3 border p-2 shadow-sm d-flex flex-column justify-content-between">
                              <div>
                                <div style={{ width: '100%', height: 74, borderRadius: 8, overflow: 'hidden', background: '#e2e8f0', marginBottom: 6 }}>
                                  {p.image ? <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="w-100 h-100 d-grid place-items-center small text-muted fw-bold">No Image</div>}
                                </div>
                                <div className="fw-bold text-dark text-truncate" style={{ fontSize: 12 }}>{p.name}</div>
                                <div className="d-flex justify-content-between align-items-center mt-1">
                                  <span className="fw-bold text-success" style={{ fontSize: 12 }}>₹{Number(p.price).toFixed(0)}</span>
                                  <span className={`badge ${Number(p.stock) <= 5 ? 'bg-danger' : 'bg-light text-dark border'}`} style={{ fontSize: 9.5 }}>Qty:{p.stock}</span>
                                </div>
                              </div>
                              <div className="d-flex gap-1 mt-2">
                                <Link to={`/product-update/${p.id}/`} className="btn btn-sm btn-outline-primary py-0 px-1 flex-fill" style={{ fontSize: 10.5 }}>Edit</Link>
                                <button type="button" onClick={() => handleDeleteProduct(p.id, p.name)} className="btn btn-sm btn-outline-danger py-0 px-1" style={{ fontSize: 10.5 }}>Del</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 1. ORDER MANAGEMENT */}
        {activeMod === 'orders' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0 text-dark">🛒 Order Management ({filteredOrders.length})</h5>
                <small className="text-muted">Accept, pack, dispatch, reject, or send WhatsApp receipts</small>
              </div>
              <div className="d-flex gap-1 flex-wrap">
                {[
                  { id: 'all', label: `All (${orders.length})` },
                  { id: 'active', label: `Active (${activeOrdersCount})` },
                  { id: 'delivered', label: 'Delivered' },
                  { id: 'cancelled', label: 'Cancelled' },
                ].map(tab => (
                  <button key={tab.id} type="button" onClick={() => setOrderFilter(tab.id)} className={`btn btn-sm fw-bold rounded-pill px-3 ${orderFilter === tab.id ? 'btn-dark' : 'btn-outline-secondary'}`}>
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group input-group-sm mb-3">
              <span className="input-group-text bg-light"><Search size={15} /></span>
              <input type="text" className="form-control" placeholder="Search Order ID, Customer Name, Phone, or Item..." value={orderSearch} onChange={e => setOrderSearch(e.target.value)} />
            </div>

            <div className="d-flex flex-column gap-3">
              {filteredOrders.length === 0 ? (
                <div className="p-4 text-center bg-light rounded-3 border text-muted">No matching orders found.</div>
              ) : filteredOrders.map(o => {
                const st = String(o.status || 'pending').toLowerCase()
                const isDelivered = st.includes('deliver')
                const isCancelled = st.includes('cancel') || st.includes('not accepted')
                const borderCol = isDelivered ? '#10b981' : isCancelled ? '#ef4444' : '#f59e0b'

                return (
                  <div key={o.id} className="p-3 rounded-4 border shadow-sm" style={{ borderLeft: `5px solid ${borderCol}`, background: '#ffffff' }}>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="badge bg-dark fs-6">#{o.id}</span>
                          <strong style={{ fontSize: 16, color: '#0f172a' }}>{o.customer_name}</strong>
                          <span className="badge bg-primary">{o.business_type}</span>
                          <span className={`badge ${o.paid_status ? 'bg-success' : 'bg-warning text-dark'}`}>
                            {o.paid_status ? 'PAID ✓' : (String(o.payment_reference || '').startsWith('UPI') ? '⏳ VERIFY UPI' : 'COD / UNPAID')}
                          </span>
                        </div>
                        <div className="mt-1 fw-bold" style={{ fontSize: 15, color: '#059669' }}>
                          Total: ₹{Number(o.total_price || 0).toFixed(2)}
                          {o.payment_reference && <span className="ms-2 badge bg-light text-dark border">Ref: {o.payment_reference}</span>}
                        </div>
                      </div>
                      <span className={`badge rounded-pill px-3 py-2 ${isDelivered ? 'bg-success' : isCancelled ? 'bg-danger' : 'bg-warning text-dark'}`}>
                        {String(o.status || 'PENDING').toUpperCase()}
                      </span>
                    </div>

                    <div className="p-2 rounded-3 bg-light border mb-2" style={{ fontSize: 13 }}>
                      <div className="fw-bold text-dark mb-1">🛍️ Items: {o.items}</div>
                      <div className="text-muted">📍 Address: {o.address}</div>
                      {o.customer_phone && <div className="text-primary fw-bold mt-1">📞 Phone: {o.customer_phone}</div>}
                    </div>

                    <div className="d-flex flex-wrap gap-2 pt-1">
                      {!isDelivered && !isCancelled && (
                        <>
                          <button type="button" onClick={() => handleOrderStatusChange(o.id, 'paid')} className="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1"><CheckCircle size={14} /> Accept / Paid</button>
                          <button type="button" onClick={() => handleOrderStatusChange(o.id, 'shipped')} className="btn btn-sm btn-primary fw-bold d-inline-flex align-items-center gap-1"><Truck size={14} /> Out for Delivery</button>
                          <button type="button" onClick={() => handleOrderStatusChange(o.id, 'delivered')} className="btn btn-sm btn-dark fw-bold d-inline-flex align-items-center gap-1">🎉 Delivered</button>
                          <button type="button" onClick={() => handleRejectOrderWithReason(o.id)} className="btn btn-sm btn-outline-danger fw-bold d-inline-flex align-items-center gap-1"><XCircle size={14} /> Reject</button>
                        </>
                      )}
                      {o.customer_phone && <a href={`tel:${o.customer_phone}`} className="btn btn-sm btn-outline-primary fw-bold d-inline-flex align-items-center gap-1"><Phone size={14} /> Call</a>}
                      <button type="button" onClick={() => openWhatsAppBill(o)} className="btn btn-sm fw-bold d-inline-flex align-items-center gap-1" style={{ background: '#25D366', color: '#ffffff', border: 'none' }}><MessageCircle size={14} /> WhatsApp Bill</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 2. QUICK POS BILLING */}
        {activeMod === 'pos' && (
          <div>
            <h5 className="fw-bold mb-1">🧾 Quick POS Billing Counter (Walk-in / Phone Orders)</h5>
            <small className="text-muted d-block mb-3">Tap items to build an instant itemized bill and share directly on WhatsApp</small>
            <div className="row g-3">
              <div className="col-12 col-md-7">
                <input type="text" className="form-control form-control-sm mb-2" placeholder="Search item to add to bill..." value={posSearch} onChange={e => setPosSearch(e.target.value)} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                  {products.filter(p => !posSearch.trim() || p.name.toLowerCase().includes(posSearch.toLowerCase())).map(p => (
                    <button key={p.id} type="button" onClick={() => addToPosCart(p)} className="p-2 rounded-3 border bg-light text-start" style={{ cursor: 'pointer' }}>
                      <div className="fw-bold text-dark text-truncate" style={{ fontSize: 13 }}>{p.name}</div>
                      <div className="d-flex justify-content-between align-items-center mt-1">
                        <span className="text-success fw-bold" style={{ fontSize: 13 }}>₹{Number(p.price).toFixed(0)}</span>
                        <span className="badge bg-primary">+ Add</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-12 col-md-5">
                <div className="p-3 rounded-4 border bg-light">
                  <h6 className="fw-bold mb-2">Current Bill Summary</h6>
                  <input type="text" className="form-control form-control-sm mb-2" placeholder="Customer Name (optional)" value={posCustomerName} onChange={e => setPosCustomerName(e.target.value)} />
                  <input type="tel" className="form-control form-control-sm mb-2" placeholder="WhatsApp Phone (10 digits)" value={posCustomerPhone} onChange={e => setPosCustomerPhone(e.target.value)} />
                  {posCart.length === 0 ? <div className="text-center text-muted small py-3">Tap products on the left to add to bill</div> : (
                    <div className="d-flex flex-column gap-2 mb-3">
                      {posCart.map(item => (
                        <div key={item.id} className="d-flex justify-content-between align-items-center bg-white p-2 rounded-3 border">
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-bold small text-truncate">{item.name}</div>
                            <div className="small text-muted">₹{item.price} × {item.qty} = <strong>₹{(item.price * item.qty).toFixed(0)}</strong></div>
                          </div>
                          <div className="d-flex align-items-center gap-1">
                            <button type="button" onClick={() => updatePosQty(item.id, -1)} className="btn btn-sm btn-outline-danger py-0 px-2 fw-bold">-</button>
                            <span className="fw-bold small px-1">{item.qty}</span>
                            <button type="button" onClick={() => updatePosQty(item.id, 1)} className="btn btn-sm btn-outline-success py-0 px-2 fw-bold">+</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="d-flex justify-content-between align-items-center border-top pt-2 mb-2">
                    <strong>Grand Total:</strong>
                    <h5 className="fw-bold text-success mb-0">₹{posCart.reduce((acc, i) => acc + i.price * i.qty, 0).toFixed(2)}</h5>
                  </div>
                  <div className="d-flex gap-2">
                    <button type="button" onClick={() => setPosCart([])} className="btn btn-sm btn-outline-secondary fw-bold">Clear</button>
                    <button type="button" disabled={posCart.length === 0} onClick={sendPosWhatsAppReceipt} className="btn btn-sm fw-bold flex-fill" style={{ background: '#25D366', color: '#ffffff', border: 'none' }}>Send WhatsApp Receipt</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. PRODUCT MANAGEMENT */}
        {activeMod === 'products' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">📦 Product Management ({filteredProducts.length})</h5>
                <small className="text-muted">Add new products, upload live photos, edit prices & monitor stock</small>
              </div>
              <div className="d-flex gap-2">
                <Link to="/new-product/" className="btn btn-sm btn-success fw-bold px-3">+ Add Product</Link>
                <button type="button" onClick={() => setLowStockOnly(!lowStockOnly)} className={`btn btn-sm fw-bold ${lowStockOnly ? 'btn-danger' : 'btn-outline-danger'}`}>
                  <AlertCircle size={13} /> Low Stock ({lowStockCount})
                </button>
              </div>
            </div>
            <div className="row g-2 mb-3">
              <div className="col-12 col-md-7">
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-light"><Search size={15} /></span>
                  <input type="text" className="form-control" placeholder="Search product name..." value={productSearch} onChange={e => setProductSearch(e.target.value)} />
                </div>
              </div>
              <div className="col-12 col-md-5">
                <select className="form-select form-select-sm fw-bold" value={productStoreFilter} onChange={e => setProductStoreFilter(e.target.value)}>
                  <option value="all">All 3 Stores ({products.length})</option>
                  <option value="standard">ShopVerse (24/7)</option>
                  <option value="daily_needs">SingaiExpress Daily Needs</option>
                  <option value="nightbite">NightBite Cravings</option>
                </select>
              </div>
            </div>
            <div className="d-flex flex-column gap-2">
              {filteredProducts.length === 0 ? <p className="text-muted text-center py-3">No matching products found.</p> : filteredProducts.map(p => (
                <div key={p.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-3">
                    <div style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', background: '#e2e8f0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #cbd5e1' }}>
                      {p.image ? <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="fw-bold text-muted small">No Pic</span>}
                    </div>
                    <div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="badge bg-dark">{p.business_type}</span>
                        <strong style={{ fontSize: 15 }}>{p.name}</strong>
                        <span className={`badge ${Number(p.stock) <= 5 ? 'bg-danger' : 'bg-success'}`}>Stock: {p.stock}</span>
                      </div>
                      <div className="small text-muted mt-1">Price: <strong className="text-dark">₹{Number(p.price).toFixed(0)}</strong> · Cost: ₹{Number(p.total_cost).toFixed(0)} · Profit: <strong className="text-success">₹{Number(p.profit).toFixed(0)}</strong></div>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <label className="btn btn-sm btn-success fw-bold mb-0" style={{ cursor: 'pointer' }}>📷 Photo<input type="file" accept="image/*" hidden onChange={e => handleDirectPhotoUpload(p.id, p.name, e.target.files[0])} /></label>
                    <Link to={`/product-update/${p.id}/`} className="btn btn-sm btn-primary fw-bold">Edit</Link>
                    <button onClick={() => handleDeleteProduct(p.id, p.name)} className="btn btn-sm btn-outline-danger fw-bold">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. 3-STORE SWITCHBOARD */}
        {activeMod === 'timings' && (
          <div>
            <h5 className="fw-bold mb-1 d-flex align-items-center gap-2"><Store size={20} className="text-success" /> 3-Store Live Switchboard & Operating Hours</h5>
            <small className="text-muted d-block mb-3">Instantly force Open, Close, or set automatic schedule for all 3 stores</small>
            <div className="row g-3">
              {['standard', 'daily_needs', 'nightbite'].map(bKey => {
                const cfg = timingConfigs[bKey] || {}
                return (
                  <div key={bKey} className="col-12 col-md-4">
                    <div className="p-3 rounded-4 border h-100" style={{ background: '#f8fafc' }}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <strong className="text-dark">{cfg.name || bKey}</strong>
                        <span className={`badge ${cfg.manualOverride === 'force_closed' ? 'bg-danger' : 'bg-success'}`}>{cfg.manualOverride === 'force_closed' ? 'CLOSED' : cfg.manualOverride === 'always_open' ? 'OPEN 24/7' : 'SCHEDULED'}</span>
                      </div>
                      <div className="d-flex gap-1 mb-2">
                        <button type="button" onClick={() => handleTimingChange(bKey, 'manualOverride', 'always_open')} className={`btn btn-sm flex-fill fw-bold ${cfg.manualOverride === 'always_open' ? 'btn-success' : 'btn-outline-success'}`}>Open Now</button>
                        <button type="button" onClick={() => handleTimingChange(bKey, 'manualOverride', 'force_closed')} className={`btn btn-sm flex-fill fw-bold ${cfg.manualOverride === 'force_closed' ? 'btn-danger' : 'btn-outline-danger'}`}>Close Now</button>
                        <button type="button" onClick={() => handleTimingChange(bKey, 'manualOverride', 'auto')} className={`btn btn-sm flex-fill fw-bold ${(!cfg.manualOverride || cfg.manualOverride === 'auto') ? 'btn-dark' : 'btn-outline-dark'}`}>Auto</button>
                      </div>
                      <div className="row g-2 mt-1">
                        <div className="col-6"><label className="small text-muted fw-bold">Open ({formatHour12(cfg.openHour)})</label><input type="number" min="0" max="23" className="form-control form-control-sm" value={cfg.openHour ?? 8} onChange={e => handleTimingChange(bKey, 'openHour', e.target.value)} /></div>
                        <div className="col-6"><label className="small text-muted fw-bold">Close ({formatHour12(cfg.closeHour)})</label><input type="number" min="0" max="23" className="form-control form-control-sm" value={cfg.closeHour ?? 20} onChange={e => handleTimingChange(bKey, 'closeHour', e.target.value)} /></div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 5. OFFERS & BANNERS */}
        {activeMod === 'offers' && (
          <div>
            <h5 className="fw-bold mb-1">🏷️ Store Offers, Banners & Promo Control</h5>
            <small className="text-muted d-block mb-3">Update live promotional banners and discount text across your website</small>
            <div className="row g-3">
              {['standard', 'daily_needs', 'nightbite'].map(bKey => {
                const off = offerConfigs[bKey] || {}
                return (
                  <div key={bKey} className="col-12 col-md-4">
                    <div className="p-3 rounded-4 border bg-light h-100">
                      <span className="badge bg-primary text-uppercase mb-2">{bKey}</span>
                      <label className="small fw-bold text-dark d-block">Offer Headline</label>
                      <input type="text" className="form-control form-control-sm mb-2" placeholder="e.g. Flat 15% OFF Today!" value={off.title || ''} onChange={e => handleOfferFieldChange(bKey, 'title', e.target.value)} />
                      <label className="small fw-bold text-dark d-block">Offer Subtitle / Promo Code</label>
                      <input type="text" className="form-control form-control-sm mb-3" placeholder="e.g. Free delivery above ₹199" value={off.subtitle || ''} onChange={e => handleOfferFieldChange(bKey, 'subtitle', e.target.value)} />
                      <button type="button" onClick={() => setAlert({ type: 'success', title: 'Offer Published!', message: `Live offer updated for ${bKey}.`, id: Date.now() })} className="btn btn-sm btn-success w-100 fw-bold">Publish Live Offer</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 6. DELIVERY ZONES */}
        {activeMod === 'zones' && (
          <div>
            <h5 className="fw-bold mb-3">📍 Delivery Zones & Singampunari Radius Control</h5>
            <div className="p-3 rounded-4 border bg-light mb-4">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                  <h6 className="fw-bold mb-0 text-dark">Singampunari Bus Stand Delivery Radius</h6>
                  <small className="text-muted">Center: {SINGAMPUNARI_CENTER.name} · Current Limit: <strong>{deliveryRadiusKm} km</strong></small>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <input type="number" min="1" max="50" step="0.5" value={deliveryRadiusKm} onChange={(e) => setDeliveryRadiusKmState(e.target.value)} className="form-control form-control-sm fw-bold text-center" style={{ width: 80 }} />
                  <span className="small fw-bold text-muted">KM</span>
                  <button type="button" onClick={() => { const saved = setDeliveryRadiusKm(deliveryRadiusKm); setDeliveryRadiusKmState(saved); setAlert({ type: 'success', title: 'Radius Updated!', message: `Orders accepted within ${saved} km.`, id: Date.now() }) }} className="btn btn-sm btn-primary fw-bold">Save KM</button>
                </div>
              </div>
            </div>
            <h6 className="fw-bold mb-2">🏘️ Serviceable Villages & Streets ({deliveryAreas.length})</h6>
            <form onSubmit={handleAddDeliveryArea} className="d-flex gap-2 mb-3">
              <input type="text" className="form-control" placeholder="Add village/area (e.g. Kannamangalapatti, Piranmalai)" value={newAreaInput} onChange={e => setNewAreaInput(e.target.value)} />
              <button type="submit" className="btn btn-success fw-bold px-4">+ Add Area</button>
            </form>
            <div className="d-flex flex-wrap gap-2">
              {deliveryAreas.map(area => (
                <span key={area} className="badge bg-light text-dark border px-3 py-2 d-inline-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                  📍 {area}
                  <button type="button" onClick={() => handleRemoveDeliveryArea(area)} style={{ border: 'none', background: 'transparent', color: '#dc2626', fontWeight: 900, padding: 0 }}>×</button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 7. PAYMENTS */}
        {activeMod === 'payments' && (
          <div>
            <h5 className="fw-bold mb-3">💳 Payment Management & UPI Configuration</h5>
            <div className="row g-2 mb-3">
              <div className="col-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">SETTLED</small><h5 className="text-success fw-bold mb-0">₹{Number(summary.settled_transfers || 0).toFixed(0)}</h5></div></div>
              <div className="col-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">PENDING</small><h5 className="text-warning fw-bold mb-0">₹{Number(summary.pending_transfers || 0).toFixed(0)}</h5></div></div>
              <div className="col-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">REFUNDS</small><h5 className="text-danger fw-bold mb-0">₹{Number(summary.refunded_amount || 0).toFixed(0)}</h5></div></div>
            </div>
            <div className="p-3 rounded-3 border bg-light mb-3">
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-7">
                  <label className="small fw-bold d-block mb-1">Store Merchant UPI ID</label>
                  <input type="text" className="form-control form-control-sm" placeholder="e.g. singaiexpress@okaxis" value={paySettings.upiId || ''} onChange={e => setPaySettings(savePaymentSettings({ upiId: e.target.value }))} />
                </div>
                <div className="col-12 col-md-5 d-flex gap-2">
                  <button type="button" onClick={() => setAlert({ type: 'success', title: 'Saved', message: 'UPI settings updated.', id: Date.now() })} className="btn btn-sm btn-primary fw-bold flex-fill">Save Payment Settings</button>
                </div>
              </div>
            </div>
            <div className="d-flex flex-column gap-2">
              {orders.map(o => (
                <div key={o.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div><strong>#{o.id} · {o.customer_name}</strong><div className="small text-muted">Ref: {o.payment_reference || 'COD'}</div></div>
                  <div className="text-end"><strong className="text-success">₹{Number(o.total_price || 0).toFixed(2)}</strong><div><span className={`badge ${o.paid_status ? 'bg-success' : 'bg-warning text-dark'}`}>{String(o.status || '').toUpperCase()}</span></div></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. USERS */}
        {activeMod === 'users' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="fw-bold mb-0">👥 User Management ({filteredUsers.length})</h5>
              <input type="text" className="form-control form-control-sm" style={{ maxWidth: 250 }} placeholder="Search user, email, phone..." value={userSearch} onChange={e => setUserSearch(e.target.value)} />
            </div>
            <form onSubmit={e => { e.preventDefault(); runAction({ action: 'create_user', username: newUsername, email: newEmail, password: newPassword, is_staff: newIsStaff }, () => { setNewUsername(''); setNewEmail(''); setNewPassword(''); setNewIsStaff(false) }) }} className="row g-2 mb-4 p-3 bg-light rounded-3 border">
              <div className="col-12 col-md-3"><input type="text" required className="form-control" placeholder="New Username" value={newUsername} onChange={e => setNewUsername(e.target.value)} /></div>
              <div className="col-12 col-md-3"><input type="email" required className="form-control" placeholder="User Email" value={newEmail} onChange={e => setNewEmail(e.target.value)} /></div>
              <div className="col-12 col-md-3"><input type="password" required className="form-control" placeholder="Password (6+ chars)" value={newPassword} onChange={e => setNewPassword(e.target.value)} /></div>
              <div className="col-12 col-md-3 d-flex gap-2 align-items-center">
                <label className="small fw-bold mb-0 d-flex align-items-center gap-1"><input type="checkbox" checked={newIsStaff} onChange={e => setNewIsStaff(e.target.checked)} /> Staff</label>
                <button type="submit" className="btn btn-success fw-bold flex-fill">+ Create</button>
              </div>
            </form>
            <div className="d-flex flex-column gap-2">
              {filteredUsers.map(u => (
                <div key={u.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <strong>{u.username}</strong>
                      {u.is_superuser ? <span className="badge bg-warning text-dark">SuperAdmin</span> : (u.is_active ? <span className="badge bg-success">Active</span> : <span className="badge bg-danger">Blocked</span>)}
                    </div>
                    <div className="small text-muted">{u.email}</div>
                    <div className="small">📞 <strong>{u.phone || 'N/A'}</strong> · {u.orders_count} orders · ₹{Number(u.total_spent || 0).toFixed(0)}</div>
                  </div>
                  {!u.is_superuser && (
                    <div className="d-flex gap-2">
                      <button onClick={() => handleEditUser(u)} className="btn btn-sm btn-outline-primary fw-bold">Edit</button>
                      <button onClick={() => runAction({ action: 'toggle_user_block', user_id: u.id })} className="btn btn-sm btn-outline-warning fw-bold">{u.is_active ? 'Block' : 'Unblock'}</button>
                      <button onClick={() => { if (window.confirm(`Delete user ${u.username}?`)) runAction({ action: 'delete_user', user_id: u.id }) }} className="btn btn-sm btn-outline-danger fw-bold">Delete</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 9. ROLES */}
        {activeMod === 'roles' && (
          <div>
            <h5 className="fw-bold mb-3">🛡️ Role & Permission Management</h5>
            <form onSubmit={e => { e.preventDefault(); runAction({ action: 'assign_role', email: roleEmail, business_type: roleStore, role: roleName }, () => setRoleEmail('')) }} className="row g-2 mb-4 p-3 bg-light rounded-3 border">
              <div className="col-12 col-md-4"><input type="email" required className="form-control" placeholder="User Email" value={roleEmail} onChange={e => setRoleEmail(e.target.value)} /></div>
              <div className="col-6 col-md-3">
                <select className="form-select" value={roleStore} onChange={e => setRoleStore(e.target.value)}>
                  <option value="standard">ShopVerse (24/7)</option>
                  <option value="daily_needs">SingaiExpress (8AM-8PM)</option>
                  <option value="nightbite">NightBite (4PM-10PM)</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select className="form-select" value={roleName} onChange={e => setRoleName(e.target.value)}>
                  <option value="staff">Staff</option>
                  <option value="manager">Manager</option>
                  <option value="store_admin">Store Admin</option>
                </select>
              </div>
              <div className="col-12 col-md-2"><button type="submit" className="btn btn-success w-100 fw-bold">Assign Role</button></div>
            </form>
            <div className="d-flex flex-column gap-2">
              {memberships.length === 0 ? <p className="text-muted text-center">No staff roles assigned yet.</p> : memberships.map(m => (
                <div key={m.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div><strong>{m.username}</strong> <span className="badge bg-primary">{m.role}</span><div className="small text-muted">{m.email} · Store: {m.business_type}</div></div>
                  <button onClick={() => runAction({ action: 'remove_role', membership_id: m.id })} className="btn btn-sm btn-outline-danger">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 10. ANALYTICS */}
        {activeMod === 'analytics' && (
          <div>
            <h5 className="fw-bold mb-3">📊 Reports & Business Analytics</h5>
            <div className="row g-3 mb-4">
              {stores.map(s => (
                <div key={s.business_type} className="col-12 col-md-4">
                  <div className="p-3 rounded-3 border bg-light">
                    <strong className="text-uppercase text-primary small">{s.business_type}</strong>
                    <h4 className="fw-bold mb-1">₹{Number(s.revenue || 0).toFixed(0)}</h4>
                    <div className="small text-muted">{s.orders_count} orders</div>
                    <div className="progress mt-2" style={{ height: 6 }}><div className="progress-bar bg-success" style={{ width: `${Math.min(100, (Number(s.revenue || 0) / maxStoreRev) * 100)}%` }} /></div>
                  </div>
                </div>
              ))}
            </div>
            <h6 className="fw-bold mb-2">Daily Sales Breakdown</h6>
            <div className="d-flex flex-column gap-2">
              {daily_sales.length === 0 ? <p className="text-muted small">No daily sales records yet.</p> : daily_sales.map((d, idx) => (
                <div key={idx} className="p-2 px-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <span className="small fw-bold">{d.date}</span>
                  <div className="d-flex align-items-center gap-3" style={{ width: '60%' }}>
                    <div className="progress flex-fill" style={{ height: 8 }}><div className="progress-bar bg-primary" style={{ width: `${Math.min(100, (Number(d.revenue || 0) / maxDailyRev) * 100)}%` }} /></div>
                    <strong className="small text-success">₹{Number(d.revenue || 0).toFixed(0)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 11. BROADCAST */}
        {activeMod === 'broadcast' && (
          <div>
            <h5 className="fw-bold mb-1">📢 Website Announcement & Support Control</h5>
            <small className="text-muted d-block mb-3">Manage website ticker notice and customer WhatsApp support contact</small>
            <div className="p-3 rounded-4 border bg-light d-flex flex-column gap-3">
              <div><label className="small fw-bold text-dark d-block mb-1">Live Website Announcement Message</label><input type="text" className="form-control" value={siteNotice} onChange={e => setSiteNotice(e.target.value)} /></div>
              <div><label className="small fw-bold text-dark d-block mb-1">Store Customer Care / WhatsApp Number</label><input type="tel" className="form-control" placeholder="e.g. 9876543210" value={supportPhone} onChange={e => setSupportPhone(e.target.value)} /></div>
              <button type="button" onClick={() => { localStorage.setItem('sv_site_notice', siteNotice); localStorage.setItem('sv_support_phone', supportPhone); setAlert({ type: 'success', title: 'Saved!', message: 'Site notice & support contact updated.', id: Date.now() }) }} className="btn btn-primary fw-bold align-self-start px-4">Save Announcement & Support</button>
            </div>
          </div>
        )}

        {/* 12. PROFIT */}
        {activeMod === 'profit' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div><h5 className="fw-bold mb-0">🧮 Cost & Profit Margin Tracker</h5><small className="text-muted">Estimated Unit Margin Sum: <strong className="text-success">₹{totalProfitEst.toFixed(0)}</strong></small></div>
              <Link to="/nightbite-costs/" className="btn btn-sm btn-dark fw-bold">Open Full Cost Editor</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {products.map(p => (
                <div key={p.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div><strong>{p.name}</strong> <span className="badge bg-secondary">{p.business_type}</span><div className="small text-muted">Selling: ₹{Number(p.price).toFixed(0)} · Making Cost: ₹{Number(p.total_cost).toFixed(0)}</div></div>
                  <div className="text-end"><span className={`badge fs-6 ${Number(p.profit) > 0 ? 'bg-success' : 'bg-danger'}`}>+₹{Number(p.profit).toFixed(0)}</span></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 15. CHECKOUT & DELIVERY FEES */}
        {activeMod === 'checkout_rules' && (
          <div>
            <h5 className="fw-bold mb-1">✨ Checkout & Delivery Fee Controller</h5>
            <small className="text-muted d-block mb-3">Set standard delivery fee and minimum order value for Free Delivery</small>
            <div className="p-3 rounded-4 border bg-light d-flex flex-column gap-3">
              <div>
                <label className="small fw-bold text-dark d-block mb-1">Standard Delivery Fee (₹)</label>
                <input type="number" className="form-control" value={deliveryCharge} onChange={e => setDeliveryCharge(Number(e.target.value))} />
              </div>
              <div>
                <label className="small fw-bold text-dark d-block mb-1">Free Delivery Minimum Order (₹)</label>
                <input type="number" className="form-control" value={freeDeliveryMin} onChange={e => setFreeDeliveryMin(Number(e.target.value))} />
              </div>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('sv_delivery_charge', String(deliveryCharge))
                  localStorage.setItem('sv_free_delivery_min', String(freeDeliveryMin))
                  setAlert({ type: 'success', title: 'Checkout Rules Saved!', message: `Fee ₹${deliveryCharge} · Free above ₹${freeDeliveryMin}`, id: Date.now() })
                }}
                className="btn btn-primary fw-bold align-self-start px-4"
              >
                Save Checkout Rules
              </button>
            </div>
          </div>
        )}

        {/* 16. WHATSAPP CRM */}
        {activeMod === 'crm' && (
          <div>
            <h5 className="fw-bold mb-1">💬 Customer WhatsApp CRM & Promo Blast</h5>
            <small className="text-muted d-block mb-3">Tap any customer to send direct WhatsApp offers or order follow-ups</small>
            <div className="d-flex flex-column gap-2">
              {users.filter(u => !u.is_superuser).map(u => {
                const rawPh = String(u.phone || '').replace(/\D/g, '')
                const ph = rawPh.length === 10 ? `91${rawPh}` : rawPh
                const msg = encodeURIComponent(`Hi ${u.username}! 🎉 ${siteNotice}`)
                return (
                  <div key={u.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                    <div>
                      <strong>{u.username}</strong>
                      <div className="small text-muted">📞 {u.phone || 'No Phone'} · {u.orders_count} orders · ₹{Number(u.total_spent || 0).toFixed(0)}</div>
                    </div>
                    <a href={ph ? `https://wa.me{ph}?text=${msg}` : `https://wa.me{msg}`} target="_blank" rel="noreferrer" className="btn btn-sm fw-bold" style={{ background: '#25D366', color: '#ffffff' }}>
                      Send Offer
                    </a>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 13. SYSTEM */}
        {activeMod === 'system' && (
          <div>
            <h5 className="fw-bold mb-3">🖥️ System Management & Diagnostics</h5>
            <div className="p-3 rounded-4 border bg-light d-flex flex-column gap-3">
              <div className="p-3 rounded-3 bg-white border">
                <label className="small fw-bold text-dark d-block mb-1">🤖 ChatGPT (OpenAI) API Key — Live Website Analyst</label>
                <div className="d-flex gap-2">
                  <input type="password" className="form-control form-control-sm" placeholder="sk-proj-..." value={openaiKey} onChange={e => setOpenaiKey(e.target.value)} />
                  <button type="button" onClick={() => { localStorage.setItem('sv_openai_key', openaiKey.trim()); setAlert({ type: 'success', title: 'ChatGPT Connected!', message: 'AI Analyst is now active for all questions.', id: Date.now() }) }} className="btn btn-sm btn-success fw-bold px-3">Save Key</button>
                </div>
                <small className="text-muted">Paste your OpenAI API key here (or set OPENAI_API_KEY on Render) to get full AI business analysis.</small>
              </div>
              <div><strong>Backend Server:</strong> <span className="text-success fw-bold">{getApiBase()} (Connected)</span></div>
              <div><strong>Live Order Auto-Sync:</strong> <span className="badge bg-success">Active (Every 12 seconds + Sound Alert)</span></div>
              <div><strong>Delivery Center:</strong> {SINGAMPUNARI_CENTER.name} ({deliveryRadiusKm} km)</div>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" onClick={playNewOrderRingtone} className="btn btn-sm btn-primary fw-bold">🔔 Test Order Ringtone</button>
                <button type="button" onClick={() => loadData(false)} className="btn btn-sm btn-outline-dark fw-bold">↻ Force Reload Database</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default SuperAdminDashboardPage
