from django.db import models


class SMSTemplate(models.Model):
    """SMS templates - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='sms_templates')
    
    name = models.CharField(max_length=200)
    message = models.TextField()
    
    # Placeholders: {student_name}, {parent_name}, {amount}, etc.
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'sms_templates'
        ordering = ['name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return self.name


class SMSLog(models.Model):
    """SMS sending log - branch-aware."""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='sms_logs')
    
    recipient_phone = models.CharField(max_length=20)
    recipient_name = models.CharField(max_length=200)
    message = models.TextField()
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # API response
    external_reference = models.CharField(max_length=100, blank=True)
    error_message = models.TextField(blank=True)
    
    sent_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='sms_sent')
    sent_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'sms_logs'
        ordering = ['-sent_at']
        indexes = [
            models.Index(fields=['branch', 'status', 'sent_at']),
        ]
    
    def __str__(self):
        return f"SMS to {self.recipient_name} ({self.status})"


class EmailTemplate(models.Model):
    """Email templates - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='email_templates')
    
    name = models.CharField(max_length=200)
    subject = models.CharField(max_length=200)
    body_html = models.TextField()
    body_text = models.TextField(blank=True)
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'email_templates'
        ordering = ['name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return self.name


class EmailLog(models.Model):
    """Email sending log - branch-aware."""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='email_logs')
    
    recipient_email = models.EmailField()
    recipient_name = models.CharField(max_length=200)
    subject = models.CharField(max_length=200)
    body = models.TextField()
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # API response
    external_reference = models.CharField(max_length=100, blank=True)
    error_message = models.TextField(blank=True)
    
    sent_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='emails_sent')
    sent_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'email_logs'
        ordering = ['-sent_at']
        indexes = [
            models.Index(fields=['branch', 'status', 'sent_at']),
        ]
    
    def __str__(self):
        return f"Email to {self.recipient_name} ({self.status})"