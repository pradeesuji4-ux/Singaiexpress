from pathlib import Path
from datetime import datetime
import shutil
import sys

file = Path("frontend/src/pages/ProductsListPage.js")

if not file.exists():
    print("ERROR: ProductsListPage.js not found")
    sys.exit(1)

source = file.read_text()

backup = file.with_name(
    f"ProductsListPage.js.backup_dynamic_category_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)

shutil.copy2(file, backup)
print("Backup created:", backup)

# 1. Add axios import
old_import = "import React, { useEffect, useState } from 'react'\n"
new_import = old_import + "import axios from 'axios'\n"

if old_import not in source:
    print("ERROR: React import not found. No patch applied.")
    sys.exit(1)

if "import axios from 'axios'" not in source:
    source = source.replace(old_import, new_import, 1)

# 2. Add category state
old_state = "    const [activeCategory, setActiveCategory] = useState('all')\n"

new_state = """    const [activeCategory, setActiveCategory] = useState('all')
    const [storeCategories, setStoreCategories] = useState([])

    // Load categories belonging to the selected store
    useEffect(() => {
        let isMounted = true

        setActiveCategory('all')
        setStoreCategories([])

        axios.get(`/api/categories/?business_type=${encodeURIComponent(businessType)}`)
            .then(({ data }) => {
                if (isMounted && Array.isArray(data)) {
                    setStoreCategories(data)
                }
            })
            .catch(error => {
                console.error('Failed to load store categories:', error)
                if (isMounted) {
                    setStoreCategories([])
                }
            })

        return () => {
            isMounted = false
        }
    }, [businessType])
"""

if old_state not in source:
    print("ERROR: Category state location not found. No patch applied.")
    sys.exit(1)

source = source.replace(old_state, new_state, 1)

# 3. Replace hardcoded category array
old_categories = """    const categories = [
        { name: 'All', slug: 'all', icon: '🛍️' },
        { name: 'Men', slug: 'men', icon: '👔' },
        { name: 'Women', slug: 'women', icon: '👗' },
        { name: 'Home Appliances', slug: 'home-appliances', icon: '🏠' },
        { name: 'Electronics', slug: 'electronics', icon: '📱' },
        { name: 'Daily Products', slug: 'daily-products', icon: '🛒' },
        { name: 'Rental Items', slug: 'rental-items', icon: '🔄' },
    ]
"""

new_categories = """    // Dynamic categories from database
    const categoryIcons = {
        men: '👔',
        women: '👗',
        'home-appliances': '🏠',
        electronics: '📱',
        'daily-products': '🛒',
        'rental-items': '🔄',
        groceries: '🥬',
        fruits: '🍎',
        vegetables: '🥦',
        snacks: '🍿',
        beverages: '🥤',
        bakery: '🍞',
        milk: '🥛',
        meat: '🍗',
        seafood: '🐟',
        burgers: '🍔',
        sandwiches: '🥪',
        pizza: '🍕',
        fries: '🍟',
        drinks: '🥤',
        desserts: '🍰',
        shakes: '🥛',
    }

    const categories = [
        { name: 'All', slug: 'all', icon: '🛍️' },
        ...storeCategories.map(category => ({
            ...category,
            icon: categoryIcons[category.slug] || '📦',
        })),
    ]
"""

if old_categories not in source:
    print("ERROR: Hardcoded categories block not found. No patch applied.")
    sys.exit(1)

source = source.replace(old_categories, new_categories, 1)

# 4. Save patched file
file.write_text(source)

print("\nSUCCESS: Dynamic category patch applied.")
print("Backup:", backup)
