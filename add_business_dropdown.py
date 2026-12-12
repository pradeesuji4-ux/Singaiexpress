from pathlib import Path
from datetime import datetime
import shutil
import sys

ROOT = Path.cwd()
CREATE = ROOT / "frontend/src/pages/ProductCreatePage.js"
UPDATE = ROOT / "frontend/src/pages/ProductUpdatePage.js"

BACKUP = ROOT / "backups" / (
    "business_dropdown_" + datetime.now().strftime("%Y%m%d_%H%M%S")
)
BACKUP.mkdir(parents=True, exist_ok=True)

for f in (CREATE, UPDATE):
    if not f.exists():
        print("ERROR: Missing file:", f)
        sys.exit(1)
    shutil.copy2(f, BACKUP / f.name)

create = CREATE.read_text()
update = UPDATE.read_text()

# ---------- CREATE PAGE ----------

if "const [businessType, setBusinessType]" not in create:
    anchor = 'const [image, setImage] = useState(null)'
    if anchor not in create:
        print("ERROR: Create page state anchor not found.")
        sys.exit(1)

    create = create.replace(
        anchor,
        anchor + '\n    const [businessType, setBusinessType] = useState("standard")',
        1
    )

if "form_data.append('business_type', businessType)" not in create:
    anchor = "form_data.append('price', price)"
    if anchor not in create:
        print("ERROR: Create form data anchor not found.")
        sys.exit(1)

    create = create.replace(
        anchor,
        anchor + "\n        form_data.append('business_type', businessType)",
        1
    )

if "businessTypeDropdown" not in create:
    anchor = "                <span style={{ display: \"flex\" }}>"

    dropdown = '''                {/* Business Type */}
                <Form.Group controlId='businessTypeDropdown'>
                    <Form.Label>
                        <b>Business</b>
                    </Form.Label>
                    <Form.Control
                        as="select"
                        required
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                    >
                        <option value="standard">Standard Store (24 Hours)</option>
                        <option value="daily_needs">Daily Needs Express (10 AM - 8 PM)</option>
                        <option value="nightbite">NightBite (5 PM - 10 PM)</option>
                    </Form.Control>
                </Form.Group>

'''
    if anchor not in create:
        print("ERROR: Create page dropdown insertion anchor not found.")
        sys.exit(1)

    create = create.replace(anchor, dropdown + anchor, 1)


# ---------- UPDATE PAGE ----------

if "const [businessType, setBusinessType]" not in update:
    anchor = 'const [image, setImage] = useState("")'
    if anchor not in update:
        print("ERROR: Update page image state anchor not found.")
        sys.exit(1)

    update = update.replace(
        anchor,
        anchor + '\n    const [businessType, setBusinessType] = useState("standard")',
        1
    )

# Load saved business type when product details arrive
if "setBusinessType(product.business_type || 'standard')" not in update:
    anchor = "    // get product details"
    effect = '''    // Load business type when product details are available
    useEffect(() => {
        if (product && product.business_type) {
            setBusinessType(product.business_type)
        }
    }, [product])

'''
    if anchor not in update:
        print("ERROR: Update page effect insertion anchor not found.")
        sys.exit(1)

    update = update.replace(anchor, effect + anchor, 1)

if "form_data.append('business_type', businessType)" not in update:
    anchor = "form_data.append('price', price)"
    if anchor not in update:
        print("ERROR: Update form data anchor not found.")
        sys.exit(1)

    update = update.replace(
        anchor,
        anchor + "\n        form_data.append('business_type', businessType)",
        1
    )

if "businessTypeDropdown" not in update:
    anchor = "                <span style={{ display: \"flex\" }}>"

    dropdown = '''                {/* Business Type */}
                <Form.Group controlId='businessTypeDropdown'>
                    <Form.Label>
                        <b>Business</b>
                    </Form.Label>
                    <Form.Control
                        as="select"
                        required
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                    >
                        <option value="standard">Standard Store (24 Hours)</option>
                        <option value="daily_needs">Daily Needs Express (10 AM - 8 PM)</option>
                        <option value="nightbite">NightBite (5 PM - 10 PM)</option>
                    </Form.Control>
                </Form.Group>

'''
    if anchor not in update:
        print("ERROR: Update page dropdown insertion anchor not found.")
        sys.exit(1)

    update = update.replace(anchor, dropdown + anchor, 1)


# Write only after all validation checks passed
CREATE.write_text(create)
UPDATE.write_text(update)

print("BUSINESS DROPDOWN PATCH SUCCESS")
print("Backup folder:", BACKUP)
print("Updated:", CREATE)
print("Updated:", UPDATE)
