from pathlib import Path
from datetime import datetime
import shutil
import sys

views_file = Path("product/views.py")
urls_file = Path("product/urls.py")

views = views_file.read_text()
urls = urls_file.read_text()

if "class ProductCostListView" in views:
    print("Cost API views already exist. No changes made.")
    sys.exit(0)

if "path(" not in urls or "urlpatterns" not in urls:
    print("ERROR: Unexpected URL configuration.")
    sys.exit(1)

views_backup = views_file.with_name(
    f"views.py.before_cost_api_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)
urls_backup = urls_file.with_name(
    f"urls.py.before_cost_api_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)

shutil.copy2(views_file, views_backup)
shutil.copy2(urls_file, urls_backup)

# Add the dedicated serializer import
import_anchor = "from .serializers import ProductSerializer, CategorySerializer"

if views.count(import_anchor) != 1:
    print("ERROR: Serializer import anchor not found.")
    sys.exit(1)

views = views.replace(
    import_anchor,
    import_anchor + ", ProductCostSerializer",
    1
)

# Add admin-only cost API views
views += '''

# ==================================================
# ADMIN-ONLY PRODUCT COST MANAGEMENT
# ==================================================

class ProductCostListView(APIView):

    permission_classes = [permissions.IsAdminUser]

    def get(self, request):

        products = Product.objects.all().order_by("id")

        business_type = request.query_params.get("business_type")

        if business_type:
            allowed = ["daily_needs", "nightbite", "standard"]

            if business_type not in allowed:
                return Response(
                    {"success": False, "message": "Invalid business type."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            products = products.filter(business_type=business_type)

        serializer = ProductCostSerializer(
            products,
            many=True
        )

        return Response({
            "success": True,
            "count": products.count(),
            "products": serializer.data
        })


class ProductCostDetailView(APIView):

    permission_classes = [permissions.IsAdminUser]

    def get(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        serializer = ProductCostSerializer(product)

        return Response({
            "success": True,
            "product": serializer.data
        })

    def patch(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        serializer = ProductCostSerializer(
            product,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            updated_product = serializer.save()

            return Response({
                "success": True,
                "message": "Product costs updated successfully.",
                "product": ProductCostSerializer(updated_product).data
            })

        return Response({
            "success": False,
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
'''

# Add URL routes before the final urlpatterns closing bracket
url_anchor = "urlpatterns = ["

if urls.count(url_anchor) != 1:
    print("ERROR: URL patterns anchor not found.")
    shutil.copy2(views_backup, views_file)
    sys.exit(1)

routes = '''
    path(
        "admin/product-costs/",
        views.ProductCostListView.as_view(),
        name="admin-product-cost-list",
    ),

    path(
        "admin/product-costs/<int:pk>/",
        views.ProductCostDetailView.as_view(),
        name="admin-product-cost-detail",
    ),
'''

urls = urls.replace(url_anchor, url_anchor + routes, 1)

views_file.write_text(views)
urls_file.write_text(urls)

print("SUCCESS: Admin-only cost API views and URLs added.")
print("Views backup:", views_backup)
print("URLs backup:", urls_backup)
