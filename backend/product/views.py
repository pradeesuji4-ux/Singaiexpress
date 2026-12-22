
from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product, Category
from .serializers import ProductSerializer, CategorySerializer, ProductCostSerializer
from account.permissions import (
    CanManageProducts,
    CanManageCosts,
    can_manage_store,
    VALID_STORE_TYPES,
)



# ==================================================
# PRODUCT PAGINATION
# ==================================================

class ProductPagination(PageNumberPagination):

    page_size = 10

    page_size_query_param = "page_size"

    max_page_size = 50


# ==================================================
# PRODUCT LIST / SEARCH / FILTER / SORT
# ==================================================

class ProductView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        products = Product.objects.filter(
            is_active=True
        )

        # BUSINESS TYPE FILTER
        business_type = request.query_params.get("business_type")

        allowed_business_types = [
            "daily_needs",
            "nightbite",
            "standard",
        ]

        if business_type:
            if business_type not in allowed_business_types:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid business type.",
                        "allowed_business_types": allowed_business_types,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            products = products.filter(
                business_type=business_type
            )

        # CATEGORY FILTER
        category_slug = request.query_params.get("category")
        if category_slug:
            products = products.filter(
                category__slug=category_slug,
                category__is_active=True,
            )

        # SEARCH
        search = request.query_params.get("search")

        if search:
            products = products.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search) |
                Q(sku__icontains=search)
            )

        # MINIMUM PRICE
        min_price = request.query_params.get("min_price")

        if min_price:

            try:
                min_price = Decimal(min_price)

                if min_price < 0:
                    return Response(
                        {
                            "success": False,
                            "message": "Minimum price cannot be negative."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                products = products.filter(
                    price__gte=min_price
                )

            except (InvalidOperation, ValueError):
                return Response(
                    {
                        "success": False,
                        "message": "Invalid minimum price."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        # MAXIMUM PRICE
        max_price = request.query_params.get("max_price")

        if max_price:

            try:
                max_price = Decimal(max_price)

                if max_price < 0:
                    return Response(
                        {
                            "success": False,
                            "message": "Maximum price cannot be negative."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                products = products.filter(
                    price__lte=max_price
                )

            except (InvalidOperation, ValueError):
                return Response(
                    {
                        "success": False,
                        "message": "Invalid maximum price."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        # PRICE RANGE VALIDATION
        if min_price and max_price:

            if Decimal(str(min_price)) > Decimal(str(max_price)):
                return Response(
                    {
                        "success": False,
                        "message": "Minimum price cannot be greater than maximum price."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        # STOCK FILTER
        in_stock = request.query_params.get("in_stock")

        if in_stock == "true":

            products = products.filter(
                stock__gt=0
            )

        elif in_stock == "false":

            products = products.filter(
                stock=0
            )

        # SORTING
        sort_by = request.query_params.get(
            "sort",
            "-created_at"
        )

        allowed_sort_fields = [
            "price",
            "-price",
            "name",
            "-name",
            "stock",
            "-stock",
            "created_at",
            "-created_at",
        ]

        if sort_by not in allowed_sort_fields:

            return Response(
                {
                    "success": False,
                    "message": "Invalid sorting option.",
                    "allowed_sorting": allowed_sort_fields
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        products = products.order_by(sort_by)

        # PAGINATION
        paginator = ProductPagination()

        paginated_products = paginator.paginate_queryset(
            products,
            request,
            view=self
        )

        serializer = ProductSerializer(
            paginated_products,
            many=True,
            context={"request": request}
        )

        return paginator.get_paginated_response(
            serializer.data
        )


# ==================================================
# PRODUCT DETAIL
# ==================================================

class ProductDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):

        product = get_object_or_404(
            Product,
            pk=pk,
            is_active=True
        )

        serializer = ProductSerializer(
            product,
            context={"request": request}
        )

        return Response(
            {
                "success": True,
                "product": serializer.data
            },
            status=status.HTTP_200_OK
        )


# ==================================================
# CREATE PRODUCT
# ==================================================

class ProductCreateView(APIView):

    permission_classes = [CanManageProducts]

    def post(self, request):

        serializer = ProductSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            business_type = serializer.validated_data.get(
                "business_type", "standard"
            )

            if not can_manage_store(request.user, business_type):
                return Response(
                    {"success": False, "detail": "You do not manage this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            try:
                product = serializer.save()
            except Exception:
                import logging
                logging.getLogger(__name__).exception(
                    "Product creation failed."
                )
                return Response(
                    {"success": False, "detail": "Could not create product."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            return Response(
                {
                    "success": True,
                    "message": "Product created successfully.",
                    "product": ProductSerializer(
                        product,
                        context={"request": request}
                    ).data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )


# ==================================================
# UPDATE PRODUCT
# ==================================================

class ProductEditView(APIView):

    permission_classes = [CanManageProducts]

    def put(self, request, pk):
        from django.db import connection
        with connection.cursor() as cur:
            cur.execute("ALTER TABLE product_product DROP COLUMN IF EXISTS image_url;")

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductSerializer(
            product,
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            target_store = serializer.validated_data.get(
                "business_type", product.business_type
            )

            if not can_manage_store(request.user, target_store):
                return Response(
                    {"success": False, "detail": "You cannot move products into this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            updated_product = serializer.save()

            return Response(
                {
                    "success": True,
                    "message": "Product updated successfully.",
                    "product": ProductSerializer(
                        updated_product,
                        context={"request": request}
                    ).data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        if serializer.is_valid():
            target_store = serializer.validated_data.get(
                "business_type", product.business_type
            )

            if not can_manage_store(request.user, target_store):
                return Response(
                    {"success": False, "detail": "You cannot move products into this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            updated_product = serializer.save()

            return Response(
                {
                    "success": True,
                    "message": "Product partially updated successfully.",
                    "product": ProductSerializer(
                        updated_product,
                        context={"request": request}
                    ).data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )


# ==================================================
# DELETE PRODUCT
# ==================================================

class ProductDeleteView(APIView):

    permission_classes = [CanManageProducts]

    def delete(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        product.delete()

        return Response(
            {
                "success": True,
                "message": "Product deleted successfully."
            },
            status=status.HTTP_200_OK
        )



# ==================================================
# CATEGORY LIST API
# ==================================================
class CategoryListView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        categories = Category.objects.filter(
            is_active=True
        )

        business_type = request.query_params.get("business_type")

        allowed_business_types = [
            "daily_needs",
            "nightbite",
            "standard",
        ]

        if business_type:
            if business_type not in allowed_business_types:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid business type.",
                        "allowed_business_types": allowed_business_types,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            categories = categories.filter(
                business_type=business_type
            )

        categories = categories.order_by(
            "sort_order",
            "name",
        )

        serializer = CategorySerializer(
            categories,
            many=True,
        )

        return Response(serializer.data)


# ==================================================
# ADMIN-ONLY PRODUCT COST MANAGEMENT
# ==================================================

class ProductCostListView(APIView):

    permission_classes = [CanManageCosts]

    def get(self, request):

        products = Product.objects.all().order_by("id")

        business_type = request.query_params.get("business_type")

        if business_type and business_type not in VALID_STORE_TYPES:
            return Response(
                {"success": False, "message": "Invalid business type."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.is_superuser and not business_type:
            return Response(
                {
                    "success": False,
                    "message": "business_type is required for store cost access.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if business_type:
            if not can_manage_store(request.user, business_type):
                return Response(
                    {"success": False, "detail": "You do not manage this store."},
                    status=status.HTTP_403_FORBIDDEN,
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

    permission_classes = [CanManageCosts]

    def get(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductCostSerializer(product)

        return Response({
            "success": True,
            "product": serializer.data
        })

    def patch(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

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
