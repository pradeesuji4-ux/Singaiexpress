from django.db import migrations, models


def convert_owner_memberships(apps, schema_editor):
    StoreMembership = apps.get_model("account", "StoreMembership")
    StoreMembership.objects.filter(role="owner").update(role="store_admin")


def reverse_conversion(apps, schema_editor):
    # Do not convert every legitimate store_admin back to owner.
    # The original role cannot be safely reconstructed.
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("account", "0035_pendingregistrationotp_completion_expires_at_and_more"),
    ]

    operations = [
        migrations.RunPython(
            convert_owner_memberships,
            reverse_conversion,
        ),
        migrations.AlterField(
            model_name="storemembership",
            name="role",
            field=models.CharField(
                choices=[
                    ("store_admin", "Store Admin"),
                    ("manager", "Manager"),
                    ("staff", "Staff"),
                ],
                max_length=20,
            ),
        ),
    ]
