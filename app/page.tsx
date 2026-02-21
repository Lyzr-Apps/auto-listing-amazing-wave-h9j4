'use client'

import React, { useState, useCallback, useRef } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Progress } from '@/components/ui/progress'

import {
  FiGrid, FiEdit3, FiDownload, FiShoppingBag, FiImage, FiInbox,
  FiCheck, FiX, FiRefreshCw, FiChevronDown, FiChevronRight, FiSearch,
  FiPlus, FiClock, FiFileText, FiExternalLink, FiMenu, FiStar, FiTag,
  FiLoader, FiAlertCircle, FiCheckCircle, FiUpload,
  FiZap, FiPackage, FiEye
} from 'react-icons/fi'

// --- Constants ---
const CONTENT_AGENT_ID = '6999ee6ccc3835ec2882f1d8'
const EXPORT_AGENT_ID = '6999ee7fd8b0b100ee81f6fa'

// --- Types ---
interface PlatformContent {
  title: string
  description: string
  keywords: string[]
}

interface GeneratedContent {
  base_description?: string
  tiktok?: PlatformContent
  shopee?: PlatformContent
  lazada?: PlatformContent
  product_highlights?: string[]
  seo_keywords?: string[]
  word_count?: number
}

interface PlatformData {
  columns: string[]
  rows: string[][]
}

interface ExportFile {
  file_url: string
  name?: string
  format_type?: string
}

interface ExportData {
  tiktok_data?: PlatformData
  shopee_data?: PlatformData
  lazada_data?: PlatformData
  export_summary?: string
  platforms_ready?: string[]
  files?: ExportFile[]
}

interface Product {
  id: string
  name: string
  description: string
  images: string[]
  status: 'pending' | 'processing' | 'review' | 'approved' | 'listed'
  platforms: string[]
  createdAt: string
  generatedContent?: GeneratedContent
  exportData?: ExportData
  rejectionFeedback?: string
}

type ScreenType = 'dashboard' | 'review' | 'export'

// --- Sample Data ---
const SAMPLE_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Cotton T-Shirt Collection',
    description: 'Premium cotton t-shirts available in S, M, L, XL. Colors: White, Black, Navy. Price: 299 THB. Features: 100% organic cotton, pre-shrunk, reinforced stitching.',
    images: [],
    status: 'approved',
    platforms: ['TikTok', 'Shopee', 'Lazada'],
    createdAt: '2026-02-20T10:00:00Z',
    generatedContent: {
      base_description: 'Premium Cotton T-Shirt Collection - Made from 100% organic cotton for ultimate comfort and durability.',
      tiktok: { title: 'Premium Cotton Tee - Organic & Comfortable', description: 'Get the softest tees ever! 100% organic cotton, available in 4 sizes and 3 classic colors. Perfect for everyday wear.', keywords: ['cotton tee', 'organic cotton', 'premium tshirt'] },
      shopee: { title: 'Cotton T-Shirt Premium Collection S-XL', description: 'High-quality organic cotton t-shirts. Pre-shrunk with reinforced stitching for lasting comfort. Available in White, Black, and Navy.', keywords: ['cotton tshirt', 'organic', 'premium quality'] },
      lazada: { title: 'Premium Organic Cotton T-Shirt Collection', description: 'Elevate your wardrobe with our premium organic cotton t-shirts. Features reinforced stitching and pre-shrunk fabric for a perfect fit every time.', keywords: ['organic cotton tee', 'premium tshirt', 'quality basics'] },
      product_highlights: ['100% Organic Cotton', 'Pre-shrunk fabric', 'Reinforced stitching', '4 sizes available'],
      seo_keywords: ['organic cotton tshirt', 'premium tee', 'comfortable basics'],
      word_count: 520,
    },
  },
  {
    id: '2',
    name: 'Denim Jeans Premium',
    description: 'Stretch denim jeans, sizes 28-36. Dark wash and light wash. Price: 899 THB. Features: 2% elastane, YKK zipper, copper rivets.',
    images: [],
    status: 'review',
    platforms: ['Shopee', 'Lazada'],
    createdAt: '2026-02-19T14:00:00Z',
  },
  {
    id: '3',
    name: 'Silk Blouse Elegant',
    description: 'Luxurious silk blouse for women. Sizes XS-L. Colors: Ivory, Blush Pink, Champagne. Price: 1,490 THB.',
    images: [],
    status: 'pending',
    platforms: ['TikTok', 'Shopee'],
    createdAt: '2026-02-21T08:00:00Z',
  },
  {
    id: '4',
    name: 'Casual Hoodie Set',
    description: 'Matching hoodie and jogger set. Fleece-lined, S-XXL. Colors: Charcoal, Olive, Burgundy. Price: 1,290 THB per set.',
    images: [],
    status: 'processing',
    platforms: ['TikTok', 'Lazada'],
    createdAt: '2026-02-18T16:00:00Z',
  },
  {
    id: '5',
    name: 'Linen Shorts Summer',
    description: 'Lightweight linen shorts for summer. Sizes S-XL. Colors: Beige, White, Sky Blue. Price: 599 THB.',
    images: [],
    status: 'listed',
    platforms: ['TikTok', 'Shopee', 'Lazada'],
    createdAt: '2026-02-17T09:00:00Z',
  },
  {
    id: '6',
    name: 'Knit Sweater Winter',
    description: 'Chunky knit sweater. Wool blend, sizes S-L. Colors: Cream, Forest Green, Wine Red. Price: 1,190 THB.',
    images: [],
    status: 'pending',
    platforms: ['Shopee'],
    createdAt: '2026-02-21T11:00:00Z',
  },
]

// --- Markdown Renderer ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// --- Status Badge Helper ---
function getStatusBadge(status: Product['status']) {
  switch (status) {
    case 'pending':
      return <Badge variant="secondary" className="bg-muted text-muted-foreground"><FiClock className="mr-1 h-3 w-3" />Pending</Badge>
    case 'processing':
      return <Badge className="bg-accent text-accent-foreground animate-pulse"><FiLoader className="mr-1 h-3 w-3" />Processing</Badge>
    case 'review':
      return <Badge className="bg-amber-800/50 text-amber-200 border border-amber-700/50"><FiEdit3 className="mr-1 h-3 w-3" />In Review</Badge>
    case 'approved':
      return <Badge className="bg-emerald-800/50 text-emerald-200 border border-emerald-700/50"><FiCheckCircle className="mr-1 h-3 w-3" />Approved</Badge>
    case 'listed':
      return <Badge className="bg-blue-800/50 text-blue-200 border border-blue-700/50"><FiExternalLink className="mr-1 h-3 w-3" />Listed</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

// --- Platform Badge Helper ---
function getPlatformBadge(platform: string) {
  const colorMap: Record<string, string> = {
    TikTok: 'bg-pink-900/30 text-pink-300 border-pink-800/40',
    Shopee: 'bg-orange-900/30 text-orange-300 border-orange-800/40',
    Lazada: 'bg-indigo-900/30 text-indigo-300 border-indigo-800/40',
  }
  return (
    <Badge key={platform} variant="outline" className={`text-xs ${colorMap[platform] ?? 'bg-muted text-muted-foreground'}`}>
      {platform}
    </Badge>
  )
}

// --- Color map for placeholder thumbnails ---
const THUMBNAIL_COLORS = [
  'from-amber-900/60 to-amber-700/40',
  'from-emerald-900/60 to-emerald-700/40',
  'from-blue-900/60 to-blue-700/40',
  'from-rose-900/60 to-rose-700/40',
  'from-violet-900/60 to-violet-700/40',
  'from-teal-900/60 to-teal-700/40',
]

// --- Error Boundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Sidebar Navigation ---
function Sidebar({
  currentScreen,
  setCurrentScreen,
  sidebarOpen,
  setSidebarOpen,
  products,
  activeAgentId,
}: {
  currentScreen: ScreenType
  setCurrentScreen: (s: ScreenType) => void
  sidebarOpen: boolean
  setSidebarOpen: (v: boolean) => void
  products: Product[]
  activeAgentId: string | null
}) {
  const navItems: { key: ScreenType; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <FiGrid className="h-5 w-5" /> },
    { key: 'review', label: 'Review', icon: <FiEdit3 className="h-5 w-5" /> },
    { key: 'export', label: 'Export', icon: <FiDownload className="h-5 w-5" /> },
  ]

  const processingCount = products.filter(p => p.status === 'processing').length

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
            <FiShoppingBag className="h-5 w-5 text-accent-foreground" />
          </div>
          <div>
            <h1 className="font-serif text-lg font-semibold tracking-wide">ListingBot</h1>
            <p className="text-xs text-muted-foreground">Product Automation</p>
          </div>
        </div>

        <Separator className="bg-sidebar-border" />

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => (
            <button
              key={item.key}
              onClick={() => { setCurrentScreen(item.key); setSidebarOpen(false) }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentScreen === item.key ? 'bg-accent text-accent-foreground shadow-md' : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <Separator className="bg-sidebar-border" />

        {/* Agent Info Section */}
        <div className="p-4 space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">AI Agents</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === CONTENT_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
              <span className="truncate text-sidebar-foreground/80">Content Coordinator</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === EXPORT_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
              <span className="truncate text-sidebar-foreground/80">Listing Export</span>
            </div>
          </div>
        </div>

        <Separator className="bg-sidebar-border" />

        {/* Processing Queue */}
        <div className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
            <FiLoader className={`h-3 w-3 ${processingCount > 0 ? 'animate-spin' : ''}`} />
            <span>Processing Queue: {processingCount}</span>
          </div>
          {processingCount > 0 && <Progress value={50} className="h-1.5" />}
        </div>
      </aside>
    </>
  )
}

// --- Top Bar ---
function TopBar({ setSidebarOpen, currentScreen }: { setSidebarOpen: (v: boolean) => void; currentScreen: ScreenType }) {
  const titles: Record<ScreenType, string> = {
    dashboard: 'Product Queue',
    review: 'Content Generation & Review',
    export: 'Listing Export',
  }
  return (
    <div className="h-14 border-b border-border bg-card/50 backdrop-blur-sm flex items-center px-4 lg:px-6 gap-3 sticky top-0 z-30">
      <button className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors" onClick={() => setSidebarOpen(true)}>
        <FiMenu className="h-5 w-5" />
      </button>
      <h2 className="font-serif text-lg font-semibold tracking-wide">{titles[currentScreen]}</h2>
    </div>
  )
}

// --- Stat Card ---
function StatCard({ label, value, icon, colorClass }: { label: string; value: number; icon: React.ReactNode; colorClass: string }) {
  return (
    <Card className="bg-card border-border shadow-md">
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-semibold text-card-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Product Card ---
function ProductCard({
  product,
  index,
  onViewDetails,
}: {
  product: Product
  index: number
  onViewDetails: () => void
}) {
  return (
    <Card className="bg-card border-border shadow-md hover:shadow-lg transition-all duration-300 hover:border-accent/30">
      <CardContent className="p-0">
        <div className={`h-32 rounded-t-lg bg-gradient-to-br ${THUMBNAIL_COLORS[index % THUMBNAIL_COLORS.length]} flex items-center justify-center`}>
          <FiImage className="h-8 w-8 text-foreground/30" />
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif font-semibold text-sm text-card-foreground leading-tight">{product.name}</h3>
            {getStatusBadge(product.status)}
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{product.description}</p>
          <div className="flex items-center gap-1.5 flex-wrap">
            {Array.isArray(product.platforms) && product.platforms.map(p => getPlatformBadge(p))}
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <FiClock className="h-3 w-3" />
              {new Date(product.createdAt).toLocaleDateString()}
            </span>
            <Button variant="ghost" size="sm" className="text-xs h-7 hover:bg-accent hover:text-accent-foreground" onClick={onViewDetails}>
              <FiEye className="h-3 w-3 mr-1" />
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Dashboard Screen ---
function DashboardScreen({
  products,
  setProducts,
  setSelectedProduct,
  setCurrentScreen,
  showSample,
}: {
  products: Product[]
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>
  setSelectedProduct: (p: Product) => void
  setCurrentScreen: (s: ScreenType) => void
  showSample: boolean
}) {
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newProduct, setNewProduct] = useState({ name: '', description: '' })
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [uploadMsg, setUploadMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const displayProducts = showSample ? SAMPLE_PRODUCTS : products
  const filteredProducts = displayProducts.filter(p => {
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus
    const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.description.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const counts = {
    pending: displayProducts.filter(p => p.status === 'pending').length,
    review: displayProducts.filter(p => p.status === 'review').length,
    approved: displayProducts.filter(p => p.status === 'approved').length,
    listed: displayProducts.filter(p => p.status === 'listed').length,
  }

  const handleAddProduct = async () => {
    if (!newProduct.name.trim() || !newProduct.description.trim()) return
    let imageUrls: string[] = []
    if (uploadedFiles.length > 0) {
      setUploadMsg('Uploading images...')
      try {
        const uploadResult = await uploadFiles(uploadedFiles)
        if (uploadResult?.asset_ids) {
          imageUrls = uploadResult.asset_ids
        }
        setUploadMsg('Images uploaded successfully')
      } catch {
        setUploadMsg('Image upload failed, continuing without images')
      }
    }
    const product: Product = {
      id: Date.now().toString(),
      name: newProduct.name,
      description: newProduct.description,
      images: imageUrls,
      status: 'pending',
      platforms: ['TikTok', 'Shopee', 'Lazada'],
      createdAt: new Date().toISOString(),
    }
    setProducts(prev => [product, ...prev])
    setNewProduct({ name: '', description: '' })
    setUploadedFiles([])
    setUploadMsg('')
    setAddDialogOpen(false)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      setUploadedFiles(Array.from(files))
    }
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending" value={counts.pending} icon={<FiClock className="h-5 w-5 text-muted-foreground" />} colorClass="bg-muted" />
        <StatCard label="In Review" value={counts.review} icon={<FiEdit3 className="h-5 w-5 text-amber-300" />} colorClass="bg-amber-900/30" />
        <StatCard label="Approved" value={counts.approved} icon={<FiCheckCircle className="h-5 w-5 text-emerald-300" />} colorClass="bg-emerald-900/30" />
        <StatCard label="Listed" value={counts.listed} icon={<FiExternalLink className="h-5 w-5 text-blue-300" />} colorClass="bg-blue-900/30" />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-card border-border"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40 bg-card border-border">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="processing">Processing</SelectItem>
            <SelectItem value="review">In Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="listed">Listed</SelectItem>
          </SelectContent>
        </Select>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/80">
              <FiPlus className="mr-2 h-4 w-4" /> Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-serif">Add New Product</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="prod-name" className="text-sm font-medium">Product Name *</Label>
                <Input
                  id="prod-name"
                  placeholder="e.g., Cotton T-Shirt Collection"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
                  className="mt-1 bg-background border-border"
                />
              </div>
              <div>
                <Label htmlFor="prod-desc" className="text-sm font-medium">Description *</Label>
                <Textarea
                  id="prod-desc"
                  placeholder="Include sizes, prices, features, materials..."
                  value={newProduct.description}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, description: e.target.value }))}
                  rows={5}
                  className="mt-1 bg-background border-border"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Product Images</Label>
                <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={handleFileSelect} />
                <Button
                  type="button"
                  variant="outline"
                  className="mt-1 w-full border-dashed border-border hover:border-accent"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FiUpload className="mr-2 h-4 w-4" />
                  {uploadedFiles.length > 0 ? `${uploadedFiles.length} file(s) selected` : 'Upload Images'}
                </Button>
              </div>
              {uploadMsg && (
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <FiAlertCircle className="h-3 w-3" />
                  {uploadMsg}
                </div>
              )}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleAddProduct}
                className="bg-accent text-accent-foreground hover:bg-accent/80"
                disabled={!newProduct.name.trim() || !newProduct.description.trim()}
              >
                <FiPlus className="mr-2 h-4 w-4" /> Add Product
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <FiInbox className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-serif text-lg font-semibold mb-2">No products yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm">Add your first product to get started with automated listing generation across TikTok Shop, Shopee, and Lazada.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredProducts.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              index={idx}
              onViewDetails={() => {
                setSelectedProduct(product)
                setCurrentScreen('review')
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// --- Review Screen ---
function ReviewScreen({
  products,
  setProducts,
  selectedProduct,
  setSelectedProduct,
  activeAgentId,
  setActiveAgentId,
  showSample,
}: {
  products: Product[]
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>
  selectedProduct: Product | null
  setSelectedProduct: (p: Product | null) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
  showSample: boolean
}) {
  const [generating, setGenerating] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [platformTab, setPlatformTab] = useState('tiktok')
  const [rejectionText, setRejectionText] = useState('')
  const [origOpen, setOrigOpen] = useState(false)
  const [highlightsOpen, setHighlightsOpen] = useState(true)
  const [seoOpen, setSeoOpen] = useState(false)

  const allProducts = showSample ? SAMPLE_PRODUCTS : products
  const product = selectedProduct ?? (allProducts.length > 0 ? allProducts[0] : null)

  const handleGenerate = useCallback(async () => {
    if (!product) return
    setGenerating(true)
    setStatusMsg({ type: 'info', text: 'AI is generating your sales copy...' })
    setActiveAgentId(CONTENT_AGENT_ID)

    try {
      const result = await callAIAgent(product.description, CONTENT_AGENT_ID)

      if (result?.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          data = parseLLMJson(data)
        }
        if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
          data = parseLLMJson(result?.response)
        }

        const content: GeneratedContent = {
          base_description: data?.base_description ?? '',
          tiktok: {
            title: data?.tiktok?.title ?? '',
            description: data?.tiktok?.description ?? '',
            keywords: Array.isArray(data?.tiktok?.keywords) ? data.tiktok.keywords : [],
          },
          shopee: {
            title: data?.shopee?.title ?? '',
            description: data?.shopee?.description ?? '',
            keywords: Array.isArray(data?.shopee?.keywords) ? data.shopee.keywords : [],
          },
          lazada: {
            title: data?.lazada?.title ?? '',
            description: data?.lazada?.description ?? '',
            keywords: Array.isArray(data?.lazada?.keywords) ? data.lazada.keywords : [],
          },
          product_highlights: Array.isArray(data?.product_highlights) ? data.product_highlights : [],
          seo_keywords: Array.isArray(data?.seo_keywords) ? data.seo_keywords : [],
          word_count: data?.word_count ?? 0,
        }

        if (!showSample) {
          setProducts(prev => prev.map(p => p.id === product.id ? { ...p, generatedContent: content, status: 'review' as const } : p))
          setSelectedProduct({ ...product, generatedContent: content, status: 'review' })
        }
        setStatusMsg({ type: 'success', text: 'Content generated successfully! Review and approve below.' })
      } else {
        setStatusMsg({ type: 'error', text: result?.error ?? 'Failed to generate content. Please try again.' })
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'An unexpected error occurred. Please try again.' })
    } finally {
      setGenerating(false)
      setActiveAgentId(null)
    }
  }, [product, showSample, setProducts, setSelectedProduct, setActiveAgentId])

  const handleApproveAll = () => {
    if (!product) return
    if (!showSample) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, status: 'approved' as const } : p))
      setSelectedProduct({ ...product, status: 'approved' })
    }
    setStatusMsg({ type: 'success', text: 'All content approved! Head to Export to prepare listing files.' })
  }

  const handleReject = () => {
    if (!product || !rejectionText.trim()) return
    if (!showSample) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, status: 'pending' as const, rejectionFeedback: rejectionText } : p))
      setSelectedProduct({ ...product, status: 'pending', rejectionFeedback: rejectionText })
    }
    setRejectionText('')
    setStatusMsg({ type: 'info', text: 'Content rejected. Adjust your feedback and regenerate.' })
  }

  if (!product) {
    return (
      <div className="p-6">
        <Card className="bg-card border-border">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <FiEdit3 className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-serif text-lg font-semibold mb-2">No product selected</h3>
            <p className="text-sm text-muted-foreground">Select a product from the Dashboard to review and generate content.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const gc = product.generatedContent

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {/* Product Selector */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select
          value={product.id}
          onValueChange={(val) => {
            const found = allProducts.find(p => p.id === val)
            if (found) setSelectedProduct(found)
          }}
        >
          <SelectTrigger className="w-64 bg-card border-border">
            <SelectValue placeholder="Select a product" />
          </SelectTrigger>
          <SelectContent>
            {allProducts.map(p => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {getStatusBadge(product.status)}
      </div>

      {/* Status Message */}
      {statusMsg && (
        <div className={`flex items-start gap-2 p-3 rounded-lg text-sm ${statusMsg.type === 'success' ? 'bg-emerald-900/20 text-emerald-300 border border-emerald-800/40' : statusMsg.type === 'error' ? 'bg-red-900/20 text-red-300 border border-red-800/40' : 'bg-accent/10 text-accent-foreground border border-accent/20'}`}>
          {statusMsg.type === 'success' ? <FiCheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" /> : statusMsg.type === 'error' ? <FiAlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" /> : <FiZap className="h-4 w-4 mt-0.5 flex-shrink-0" />}
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="ml-auto flex-shrink-0 hover:opacity-70"><FiX className="h-4 w-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column - Images */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="bg-card border-border shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-sm">Product Images</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className={`aspect-square rounded-lg bg-gradient-to-br ${THUMBNAIL_COLORS[Number(product.id) % THUMBNAIL_COLORS.length]} flex items-center justify-center`}>
                <FiImage className="h-16 w-16 text-foreground/20" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map(i => (
                  <div key={i} className="aspect-square rounded-md bg-muted flex items-center justify-center">
                    <FiImage className="h-6 w-6 text-muted-foreground/30" />
                  </div>
                ))}
              </div>
              <Separator className="bg-border" />
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Watermark Removal</Label>
                <Switch disabled />
              </div>
              <p className="text-xs text-muted-foreground/70">Watermark removal handled by external Nano Banana Pro API</p>
            </CardContent>
          </Card>

          {/* Original Description */}
          <Collapsible open={origOpen} onOpenChange={setOrigOpen}>
            <Card className="bg-card border-border shadow-md">
              <CollapsibleTrigger asChild>
                <CardHeader className="pb-3 cursor-pointer hover:bg-muted/30 transition-colors rounded-t-lg">
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-serif text-sm">Original Description</CardTitle>
                    {origOpen ? <FiChevronDown className="h-4 w-4 text-muted-foreground" /> : <FiChevronRight className="h-4 w-4 text-muted-foreground" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </div>

        {/* Right Column - Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* Generate CTA */}
          {!gc && !generating && (
            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto">
                  <FiZap className="h-8 w-8 text-accent" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold mb-1">Generate Sales Content</h3>
                  <p className="text-sm text-muted-foreground">AI will create optimized listings for TikTok Shop, Shopee, and Lazada from your product description.</p>
                </div>
                <Button
                  onClick={handleGenerate}
                  className="bg-accent text-accent-foreground hover:bg-accent/80 px-8 py-2.5"
                  size="lg"
                >
                  <FiZap className="mr-2 h-4 w-4" /> Generate Content
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Loading Skeleton */}
          {generating && (
            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <FiLoader className="h-5 w-5 animate-spin text-accent" />
                  <span className="text-sm font-medium">AI is generating your sales copy...</span>
                </div>
                <Skeleton className="h-4 w-3/4 bg-muted" />
                <Skeleton className="h-4 w-full bg-muted" />
                <Skeleton className="h-4 w-5/6 bg-muted" />
                <Separator className="bg-border" />
                <div className="grid grid-cols-3 gap-3">
                  <Skeleton className="h-20 rounded-lg bg-muted" />
                  <Skeleton className="h-20 rounded-lg bg-muted" />
                  <Skeleton className="h-20 rounded-lg bg-muted" />
                </div>
                <Skeleton className="h-4 w-2/3 bg-muted" />
                <Skeleton className="h-4 w-full bg-muted" />
              </CardContent>
            </Card>
          )}

          {/* Generated Content */}
          {gc && !generating && (
            <>
              {/* Base Description */}
              {gc.base_description && (
                <Card className="bg-card border-border shadow-md">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="font-serif text-sm">Base Description</CardTitle>
                      {gc.word_count ? (
                        <Badge variant="secondary" className="text-xs">{gc.word_count} words</Badge>
                      ) : null}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="max-h-40">
                      <div className="text-sm text-muted-foreground leading-relaxed">
                        {renderMarkdown(gc.base_description)}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}

              {/* Platform Tabs */}
              <Card className="bg-card border-border shadow-md">
                <CardContent className="p-0">
                  <Tabs value={platformTab} onValueChange={setPlatformTab}>
                    <TabsList className="w-full rounded-none rounded-t-lg bg-muted/50 border-b border-border h-11">
                      <TabsTrigger value="tiktok" className="flex-1 text-xs font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm">TikTok Shop</TabsTrigger>
                      <TabsTrigger value="shopee" className="flex-1 text-xs font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm">Shopee</TabsTrigger>
                      <TabsTrigger value="lazada" className="flex-1 text-xs font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm">Lazada</TabsTrigger>
                    </TabsList>

                    {['tiktok', 'shopee', 'lazada'].map(platform => {
                      const pData = gc?.[platform as 'tiktok' | 'shopee' | 'lazada']
                      return (
                        <TabsContent key={platform} value={platform} className="p-4 space-y-4 mt-0">
                          {pData ? (
                            <>
                              <div>
                                <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
                                <div className="p-3 bg-background rounded-lg border border-border text-sm font-medium">
                                  {pData.title || 'No title generated'}
                                </div>
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
                                <ScrollArea className="max-h-48">
                                  <div className="p-3 bg-background rounded-lg border border-border text-sm text-muted-foreground leading-relaxed">
                                    {renderMarkdown(pData.description || 'No description generated')}
                                  </div>
                                </ScrollArea>
                              </div>
                              <div>
                                <Label className="text-xs text-muted-foreground mb-1 block">Keywords</Label>
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(pData.keywords) && pData.keywords.length > 0 ? (
                                    pData.keywords.map((kw, i) => (
                                      <Badge key={i} variant="outline" className="text-xs bg-muted/50">
                                        <FiTag className="mr-1 h-2.5 w-2.5" />{kw}
                                      </Badge>
                                    ))
                                  ) : (
                                    <span className="text-xs text-muted-foreground">No keywords generated</span>
                                  )}
                                </div>
                              </div>
                            </>
                          ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">No content generated for this platform yet.</p>
                          )}
                        </TabsContent>
                      )
                    })}
                  </Tabs>
                </CardContent>
              </Card>

              {/* Highlights */}
              <Collapsible open={highlightsOpen} onOpenChange={setHighlightsOpen}>
                <Card className="bg-card border-border shadow-md">
                  <CollapsibleTrigger asChild>
                    <CardHeader className="pb-3 cursor-pointer hover:bg-muted/30 transition-colors rounded-t-lg">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-serif text-sm">Product Highlights</CardTitle>
                        {highlightsOpen ? <FiChevronDown className="h-4 w-4 text-muted-foreground" /> : <FiChevronRight className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      {Array.isArray(gc.product_highlights) && gc.product_highlights.length > 0 ? (
                        <ul className="space-y-2">
                          {gc.product_highlights.map((h, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <FiStar className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">No highlights available.</p>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* SEO Keywords */}
              <Collapsible open={seoOpen} onOpenChange={setSeoOpen}>
                <Card className="bg-card border-border shadow-md">
                  <CollapsibleTrigger asChild>
                    <CardHeader className="pb-3 cursor-pointer hover:bg-muted/30 transition-colors rounded-t-lg">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-serif text-sm">SEO Keywords</CardTitle>
                        {seoOpen ? <FiChevronDown className="h-4 w-4 text-muted-foreground" /> : <FiChevronRight className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(gc.seo_keywords) && gc.seo_keywords.length > 0 ? (
                          gc.seo_keywords.map((kw, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{kw}</Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">No SEO keywords available.</span>
                        )}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Action Bar */}
              <Card className="bg-card border-border shadow-md">
                <CardContent className="p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button onClick={handleApproveAll} className="flex-1 bg-emerald-800/60 text-emerald-100 hover:bg-emerald-700/60 border border-emerald-700/40">
                      <FiCheck className="mr-2 h-4 w-4" /> Approve All
                    </Button>
                    <Button onClick={handleGenerate} variant="outline" className="flex-1 border-border hover:bg-muted">
                      <FiRefreshCw className="mr-2 h-4 w-4" /> Regenerate
                    </Button>
                  </div>
                  <Separator className="bg-border" />
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1 block">Rejection Feedback</Label>
                    <Textarea
                      placeholder="Describe what to change..."
                      value={rejectionText}
                      onChange={(e) => setRejectionText(e.target.value)}
                      rows={3}
                      className="bg-background border-border text-sm"
                    />
                    <Button
                      onClick={handleReject}
                      variant="outline"
                      className="mt-2 border-red-800/50 text-red-300 hover:bg-red-900/20"
                      disabled={!rejectionText.trim()}
                    >
                      <FiX className="mr-2 h-4 w-4" /> Reject & Regenerate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// --- Export Screen ---
function ExportScreen({
  products,
  setProducts,
  selectedProduct,
  setSelectedProduct,
  activeAgentId,
  setActiveAgentId,
  showSample,
}: {
  products: Product[]
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>
  selectedProduct: Product | null
  setSelectedProduct: (p: Product | null) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
  showSample: boolean
}) {
  const [exporting, setExporting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [instructionsOpen, setInstructionsOpen] = useState(false)

  const allProducts = showSample ? SAMPLE_PRODUCTS : products
  const approvedProducts = allProducts.filter(p => p.status === 'approved' || p.status === 'listed')
  const product = selectedProduct && (selectedProduct.status === 'approved' || selectedProduct.status === 'listed')
    ? selectedProduct
    : approvedProducts.length > 0 ? approvedProducts[0] : null

  const handleExport = useCallback(async () => {
    if (!product?.generatedContent) {
      setStatusMsg({ type: 'error', text: 'No approved content to export. Generate and approve content first.' })
      return
    }
    setExporting(true)
    setStatusMsg({ type: 'info', text: 'Preparing your listing templates...' })
    setActiveAgentId(EXPORT_AGENT_ID)

    try {
      const gc = product.generatedContent
      const message = `Export listings for product: ${product.name}.
TikTok Title: ${gc.tiktok?.title ?? 'N/A'}
TikTok Description: ${gc.tiktok?.description ?? 'N/A'}
TikTok Keywords: ${Array.isArray(gc.tiktok?.keywords) ? gc.tiktok.keywords.join(', ') : 'N/A'}
Shopee Title: ${gc.shopee?.title ?? 'N/A'}
Shopee Description: ${gc.shopee?.description ?? 'N/A'}
Shopee Keywords: ${Array.isArray(gc.shopee?.keywords) ? gc.shopee.keywords.join(', ') : 'N/A'}
Lazada Title: ${gc.lazada?.title ?? 'N/A'}
Lazada Description: ${gc.lazada?.description ?? 'N/A'}
Lazada Keywords: ${Array.isArray(gc.lazada?.keywords) ? gc.lazada.keywords.join(', ') : 'N/A'}
Product Highlights: ${Array.isArray(gc.product_highlights) ? gc.product_highlights.join(', ') : 'N/A'}
Original Description: ${product.description}`

      const result = await callAIAgent(message, EXPORT_AGENT_ID)

      if (result?.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          data = parseLLMJson(data)
        }
        if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
          data = parseLLMJson(result?.response)
        }

        const files = Array.isArray(result?.module_outputs?.artifact_files)
          ? result.module_outputs.artifact_files
          : []

        const exportData: ExportData = {
          tiktok_data: data?.tiktok_data ? {
            columns: Array.isArray(data.tiktok_data.columns) ? data.tiktok_data.columns : [],
            rows: Array.isArray(data.tiktok_data.rows) ? data.tiktok_data.rows : [],
          } : undefined,
          shopee_data: data?.shopee_data ? {
            columns: Array.isArray(data.shopee_data.columns) ? data.shopee_data.columns : [],
            rows: Array.isArray(data.shopee_data.rows) ? data.shopee_data.rows : [],
          } : undefined,
          lazada_data: data?.lazada_data ? {
            columns: Array.isArray(data.lazada_data.columns) ? data.lazada_data.columns : [],
            rows: Array.isArray(data.lazada_data.rows) ? data.lazada_data.rows : [],
          } : undefined,
          export_summary: data?.export_summary ?? '',
          platforms_ready: Array.isArray(data?.platforms_ready) ? data.platforms_ready : [],
          files: files.map((f: Record<string, string>) => ({
            file_url: f?.file_url ?? '',
            name: f?.name ?? 'Download',
            format_type: f?.format_type ?? '',
          })),
        }

        if (!showSample) {
          setProducts(prev => prev.map(p => p.id === product.id ? { ...p, exportData, status: 'listed' as const } : p))
          setSelectedProduct({ ...product, exportData, status: 'listed' })
        }
        setStatusMsg({ type: 'success', text: 'Listing templates prepared successfully! Download your files below.' })
      } else {
        setStatusMsg({ type: 'error', text: result?.error ?? 'Export failed. Please try again.' })
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'An unexpected error occurred during export.' })
    } finally {
      setExporting(false)
      setActiveAgentId(null)
    }
  }, [product, showSample, setProducts, setSelectedProduct, setActiveAgentId])

  const ed = product?.exportData

  // For sample mode, create mock export data
  const sampleExportData: ExportData | undefined = showSample && product?.id === '1' ? {
    tiktok_data: {
      columns: ['Product Name', 'Title', 'Description', 'Keywords', 'Price'],
      rows: [['Cotton T-Shirt Collection', 'Premium Cotton Tee - Organic & Comfortable', 'Get the softest tees ever!', 'cotton tee, organic', '299']],
    },
    shopee_data: {
      columns: ['Product Name', 'Title', 'Description', 'Keywords', 'Price'],
      rows: [['Cotton T-Shirt Collection', 'Cotton T-Shirt Premium Collection S-XL', 'High-quality organic cotton t-shirts.', 'cotton tshirt, organic', '299']],
    },
    lazada_data: {
      columns: ['Product Name', 'Title', 'Description', 'Keywords', 'Price'],
      rows: [['Cotton T-Shirt Collection', 'Premium Organic Cotton T-Shirt Collection', 'Elevate your wardrobe.', 'organic cotton tee', '299']],
    },
    export_summary: 'All 3 platforms ready for upload. Files formatted according to each platform bulk upload specification.',
    platforms_ready: ['TikTok Shop', 'Shopee', 'Lazada'],
  } : undefined

  const displayExport = ed ?? sampleExportData

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {/* Product Selector */}
      {approvedProducts.length > 0 ? (
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            value={product?.id ?? ''}
            onValueChange={(val) => {
              const found = allProducts.find(p => p.id === val)
              if (found) setSelectedProduct(found)
            }}
          >
            <SelectTrigger className="w-64 bg-card border-border">
              <SelectValue placeholder="Select approved product" />
            </SelectTrigger>
            <SelectContent>
              {approvedProducts.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {product && getStatusBadge(product.status)}
        </div>
      ) : null}

      {/* Status Message */}
      {statusMsg && (
        <div className={`flex items-start gap-2 p-3 rounded-lg text-sm ${statusMsg.type === 'success' ? 'bg-emerald-900/20 text-emerald-300 border border-emerald-800/40' : statusMsg.type === 'error' ? 'bg-red-900/20 text-red-300 border border-red-800/40' : 'bg-accent/10 text-accent-foreground border border-accent/20'}`}>
          {statusMsg.type === 'success' ? <FiCheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" /> : statusMsg.type === 'error' ? <FiAlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" /> : <FiZap className="h-4 w-4 mt-0.5 flex-shrink-0" />}
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="ml-auto flex-shrink-0 hover:opacity-70"><FiX className="h-4 w-4" /></button>
        </div>
      )}

      {!product ? (
        <Card className="bg-card border-border">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <FiPackage className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-serif text-lg font-semibold mb-2">No approved products</h3>
            <p className="text-sm text-muted-foreground max-w-sm">Approve product content in the Review screen before exporting listing templates.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Export CTA */}
          {!displayExport && !exporting && (
            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto">
                  <FiFileText className="h-8 w-8 text-accent" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold mb-1">Prepare Listing Templates</h3>
                  <p className="text-sm text-muted-foreground">Generate platform-specific Excel templates ready for bulk upload to TikTok Shop, Shopee, and Lazada.</p>
                </div>
                <Button
                  onClick={handleExport}
                  className="bg-accent text-accent-foreground hover:bg-accent/80 px-8 py-2.5"
                  size="lg"
                >
                  <FiDownload className="mr-2 h-4 w-4" /> Prepare Listings
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Loading State */}
          {exporting && (
            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <FiLoader className="h-5 w-5 animate-spin text-accent" />
                  <span className="text-sm font-medium">Preparing your listing templates...</span>
                </div>
                <Skeleton className="h-20 w-full bg-muted rounded-lg" />
                <div className="grid grid-cols-3 gap-3">
                  <Skeleton className="h-12 rounded-lg bg-muted" />
                  <Skeleton className="h-12 rounded-lg bg-muted" />
                  <Skeleton className="h-12 rounded-lg bg-muted" />
                </div>
                <Skeleton className="h-32 w-full bg-muted rounded-lg" />
              </CardContent>
            </Card>
          )}

          {/* Export Results */}
          {displayExport && !exporting && (
            <>
              {/* Export Summary */}
              {displayExport.export_summary && (
                <Card className="bg-card border-border shadow-md">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <FiCheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium mb-1">Export Summary</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">{displayExport.export_summary}</p>
                        {Array.isArray(displayExport.platforms_ready) && displayExport.platforms_ready.length > 0 && (
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            {displayExport.platforms_ready.map((p, i) => (
                              <Badge key={i} className="bg-emerald-900/30 text-emerald-300 border border-emerald-800/40 text-xs">{p}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* File Downloads */}
              {Array.isArray(displayExport.files) && displayExport.files.length > 0 && (
                <Card className="bg-card border-border shadow-md">
                  <CardHeader className="pb-3">
                    <CardTitle className="font-serif text-sm">Download Files</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {displayExport.files.map((file, i) => (
                      <a
                        key={i}
                        href={file.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors border border-border"
                      >
                        <FiFileText className="h-5 w-5 text-accent" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{file.name || `File ${i + 1}`}</p>
                          {file.format_type && <p className="text-xs text-muted-foreground">{file.format_type}</p>}
                        </div>
                        <FiExternalLink className="h-4 w-4 text-muted-foreground" />
                      </a>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Platform Data Tables */}
              {[
                { key: 'tiktok_data' as const, label: 'TikTok Shop', color: 'pink' },
                { key: 'shopee_data' as const, label: 'Shopee', color: 'orange' },
                { key: 'lazada_data' as const, label: 'Lazada', color: 'indigo' },
              ].map(({ key, label, color }) => {
                const pData = displayExport[key]
                const cols = Array.isArray(pData?.columns) ? pData.columns : []
                const rows = Array.isArray(pData?.rows) ? pData.rows : []
                const isReady = Array.isArray(displayExport.platforms_ready) && displayExport.platforms_ready.some(p => p.toLowerCase().includes(label.toLowerCase().split(' ')[0]))

                return (
                  <Card key={key} className="bg-card border-border shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-serif text-sm flex items-center gap-2">
                          {label}
                          {isReady ? (
                            <Badge className="bg-emerald-900/30 text-emerald-300 border border-emerald-800/40 text-xs"><FiCheckCircle className="mr-1 h-2.5 w-2.5" />Ready</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">Not Ready</Badge>
                          )}
                        </CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {cols.length > 0 ? (
                        <ScrollArea className="max-h-60">
                          <Table>
                            <TableHeader>
                              <TableRow className="border-border">
                                {cols.map((col, ci) => (
                                  <TableHead key={ci} className="text-xs font-medium text-muted-foreground whitespace-nowrap">{col}</TableHead>
                                ))}
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {rows.slice(0, 5).map((row, ri) => (
                                <TableRow key={ri} className="border-border">
                                  {Array.isArray(row) ? row.map((cell, ci) => (
                                    <TableCell key={ci} className="text-xs py-2 max-w-[200px] truncate">{String(cell ?? '')}</TableCell>
                                  )) : (
                                    <TableCell className="text-xs py-2">{String(row ?? '')}</TableCell>
                                  )}
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                          {rows.length > 5 && (
                            <p className="text-xs text-muted-foreground text-center py-2">Showing 5 of {rows.length} rows</p>
                          )}
                        </ScrollArea>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">No data generated for this platform.</p>
                      )}
                    </CardContent>
                  </Card>
                )
              })}

              {/* Re-export Button */}
              <div className="flex justify-center">
                <Button
                  onClick={handleExport}
                  variant="outline"
                  className="border-border hover:bg-muted"
                >
                  <FiRefreshCw className="mr-2 h-4 w-4" /> Re-export Listings
                </Button>
              </div>

              {/* Instructions Panel */}
              <Collapsible open={instructionsOpen} onOpenChange={setInstructionsOpen}>
                <Card className="bg-card border-border shadow-md">
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors rounded-t-lg">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-serif text-sm">How to use with Playwright Bot</CardTitle>
                        {instructionsOpen ? <FiChevronDown className="h-4 w-4 text-muted-foreground" /> : <FiChevronRight className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <ol className="space-y-3 text-sm text-muted-foreground">
                        <li className="flex gap-2">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">1</span>
                          <span>Download the Excel templates for each platform from the links above.</span>
                        </li>
                        <li className="flex gap-2">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">2</span>
                          <span>Place the Excel files in the Playwright bot input directory.</span>
                        </li>
                        <li className="flex gap-2">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">3</span>
                          <span>Ensure product images are accessible at the paths specified in the templates.</span>
                        </li>
                        <li className="flex gap-2">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">4</span>
                          <span>Run the Playwright automation script to bulk upload listings to each platform.</span>
                        </li>
                        <li className="flex gap-2">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">5</span>
                          <span>Monitor the automation log for any upload errors or required manual review steps.</span>
                        </li>
                      </ol>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            </>
          )}
        </>
      )}
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <Sidebar
          currentScreen={currentScreen}
          setCurrentScreen={setCurrentScreen}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          products={showSample ? SAMPLE_PRODUCTS : products}
          activeAgentId={activeAgentId}
        />

        <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
          <TopBar setSidebarOpen={setSidebarOpen} currentScreen={currentScreen} />

          {/* Sample Data Toggle */}
          <div className="px-4 lg:px-6 pt-4 flex items-center justify-end gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={showSample}
              onCheckedChange={setShowSample}
            />
          </div>

          <ScrollArea className="flex-1">
            {currentScreen === 'dashboard' && (
              <DashboardScreen
                products={products}
                setProducts={setProducts}
                setSelectedProduct={(p) => { setSelectedProduct(p); }}
                setCurrentScreen={setCurrentScreen}
                showSample={showSample}
              />
            )}
            {currentScreen === 'review' && (
              <ReviewScreen
                products={products}
                setProducts={setProducts}
                selectedProduct={selectedProduct}
                setSelectedProduct={setSelectedProduct}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
                showSample={showSample}
              />
            )}
            {currentScreen === 'export' && (
              <ExportScreen
                products={products}
                setProducts={setProducts}
                selectedProduct={selectedProduct}
                setSelectedProduct={setSelectedProduct}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
                showSample={showSample}
              />
            )}
          </ScrollArea>
        </main>
      </div>
    </ErrorBoundary>
  )
}
