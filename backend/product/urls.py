
from django.urls import path

from . import views


app_name = "product"

urlpatterns = [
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

    path(
        "categories/",
        views.CategoryListView.as_view(),
        name="categories-list",
    ),


    path(
        "products/",
        views.ProductView.as_view(),
        name="products-list"
    ),

    path(
        "product/<int:pk>/",
        views.ProductDetailView.as_view(),
        name="product-details"
    ),

    path(
        "product-create/",
        views.ProductCreateView.as_view(),
        name="product-create"
    ),

    path(
        "product-photo/<int:pk>/",
        views.ProductPhotoUploadView.as_view(),
        name="product-photo"
    ),

    path(
        "product-update/<int:pk>/",
        views.ProductEditView.as_view(),
        name="product-update"
    ),

    path(
        "product-delete/<int:pk>/",
        views.ProductDeleteView.as_view(),
        name="product-delete"
    ),

]

