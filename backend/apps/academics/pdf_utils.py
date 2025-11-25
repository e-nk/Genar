"""
PDF Generation Utilities for Academic Reports

This module provides reusable PDF generation functionality using xhtml2pdf.
"""
import io
import base64
import requests
from django.template.loader import render_to_string
from django.http import HttpResponse
from xhtml2pdf import pisa


def fetch_image_as_base64(url: str) -> str:
    """
    Fetch an image from URL and convert to base64 data URI.
    This solves CORS issues by embedding images directly in the HTML.
    """
    if not url:
        return ''

    try:
        response = requests.get(url, timeout=10)
        if response.status_code == 200:
            content_type = response.headers.get('content-type', 'image/png')
            base64_data = base64.b64encode(response.content).decode('utf-8')
            return f'data:{content_type};base64,{base64_data}'
    except Exception as e:
        print(f"Failed to fetch image {url}: {e}")

    return ''


def render_to_pdf(template_name: str, context: dict) -> io.BytesIO:
    """
    Render an HTML template to PDF.

    Args:
        template_name: Path to the HTML template
        context: Context dictionary for the template

    Returns:
        BytesIO object containing the PDF
    """
    html_string = render_to_string(template_name, context)

    result = io.BytesIO()
    pdf = pisa.pisaDocument(
        io.BytesIO(html_string.encode("UTF-8")),
        result,
        encoding='UTF-8'
    )

    if pdf.err:
        raise Exception(f"PDF generation failed: {pdf.err}")

    result.seek(0)
    return result


def generate_pdf_response(template_name: str, context: dict, filename: str) -> HttpResponse:
    """
    Generate a PDF and return it as an HTTP response for download.

    Args:
        template_name: Path to the HTML template
        context: Context dictionary for the template
        filename: Name of the downloaded file (without .pdf extension)

    Returns:
        HttpResponse with PDF content
    """
    pdf_buffer = render_to_pdf(template_name, context)

    response = HttpResponse(pdf_buffer, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="{filename}.pdf"'

    return response


def generate_pdf_inline_response(template_name: str, context: dict, filename: str) -> HttpResponse:
    """
    Generate a PDF and return it as an inline HTTP response (view in browser).

    Args:
        template_name: Path to the HTML template
        context: Context dictionary for the template
        filename: Name of the file

    Returns:
        HttpResponse with PDF content
    """
    pdf_buffer = render_to_pdf(template_name, context)

    response = HttpResponse(pdf_buffer, content_type='application/pdf')
    response['Content-Disposition'] = f'inline; filename="{filename}.pdf"'

    return response
