from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("account", "0036_store_membership_store_admin"),
    ]

    operations = [
        migrations.AddField(
            model_name="passwordresetotp",
            name="reset_token_hash",
            field=models.CharField(blank=True, max_length=255, null=True),
        ),
        migrations.AddField(
            model_name="passwordresetotp",
            name="reset_token_expires_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
