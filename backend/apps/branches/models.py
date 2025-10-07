from django.db import models


class Branch(models.Model):
    """
    Branches within a school group.
    Single-branch schools will have one "Main" branch.
    Multi-branch schools can have multiple branches.
    """
    
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50)
    is_main = models.BooleanField(default=False)
    
    # Contact Information
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    
    # Status
    is_active = models.BooleanField(default=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'branches'
        ordering = ['-is_main', 'name']
        unique_together = ['code']
    
    def __str__(self):
        return f"{self.name} {'(Main)' if self.is_main else ''}"