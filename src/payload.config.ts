import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Categories } from './collections/Categories'
import { Customers } from './collections/Customers'
import { Documents } from './collections/Documents'
import { Favourites } from './collections/Favourites'
import { Invoices } from './collections/Invoices'
import { Leads } from './collections/Leads'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { PriceImports } from './collections/PriceImports'
import { PriceLists } from './collections/PriceLists'
import { Prices } from './collections/Prices'
import { Products } from './collections/Products'
import { StockAlerts } from './collections/StockAlerts'
import { Users } from './collections/Users'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · Fortimer admin' },
    components: { beforeDashboard: ['@/components/admin/SalesInbox#SalesInbox'] },
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [
    Orders,
    Customers,
    Invoices,
    Favourites,
    StockAlerts,
    Leads,
    Products,
    Categories,
    Media,
    Documents,
    PriceLists,
    Prices,
    PriceImports,
    Users,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Development syncs the schema automatically; production runs the migrations in src/migrations.
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [],
})
