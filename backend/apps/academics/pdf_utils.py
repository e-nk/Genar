"""
PDF Generation Utilities for Academic Reports

This module provides reusable PDF generation functionality using:
- Playwright (headless browser) for pixel-perfect PDFs from live pages
- xhtml2pdf as fallback for template-based PDFs
"""
import io
import base64
import requests
import asyncio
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


# ============================================================================
# Playwright-based PDF Generation (Pixel-Perfect)
# ============================================================================

async def _generate_pdf_from_url_async(
    url: str,
    auth_token: str = None,
    tenant: str = None,
    branch_id: str = None,
    wait_for_selector: str = '#printable-report',
    timeout: int = 30000,
) -> bytes:
    """
    Generate PDF from a URL using Playwright headless browser.
    This captures the exact page rendering for pixel-perfect output.

    Args:
        url: The URL to capture as PDF
        auth_token: Authentication token to include in cookies/headers
        tenant: Tenant subdomain for multi-tenant setup
        branch_id: Branch ID for branch isolation
        wait_for_selector: CSS selector to wait for before capturing
        timeout: Maximum time to wait in milliseconds

    Returns:
        PDF content as bytes
    """
    from playwright.async_api import async_playwright

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=['--no-sandbox', '--disable-setuid-sandbox']
        )

        context = await browser.new_context(
            viewport={'width': 794, 'height': 1123},  # A4 at 96 DPI
            device_scale_factor=2,  # High resolution
        )

        # Set cookies/headers for authentication
        if auth_token or tenant or branch_id:
            # Set localStorage values via page script after navigation
            pass

        page = await context.new_page()

        # Set extra HTTP headers
        headers = {}
        if auth_token:
            headers['Authorization'] = f'Token {auth_token}'
        if tenant:
            headers['X-Tenant'] = tenant
        if branch_id:
            headers['X-Branch'] = str(branch_id)

        if headers:
            await page.set_extra_http_headers(headers)

        try:
            # Navigate to the page
            await page.goto(url, wait_until='networkidle', timeout=timeout)

            # Wait for the report element to be visible
            if wait_for_selector:
                await page.wait_for_selector(wait_for_selector, timeout=timeout)

            # Additional wait for images to load
            await page.wait_for_timeout(1000)

            # Generate PDF
            pdf_bytes = await page.pdf(
                format='A4',
                print_background=True,
                margin={
                    'top': '10mm',
                    'right': '10mm',
                    'bottom': '10mm',
                    'left': '10mm'
                },
                scale=1,
            )

            return pdf_bytes

        finally:
            await browser.close()


def generate_pdf_from_url(
    url: str,
    auth_token: str = None,
    tenant: str = None,
    branch_id: str = None,
    wait_for_selector: str = '#printable-report',
    timeout: int = 30000,
) -> bytes:
    """
    Synchronous wrapper for generating PDF from URL.

    Args:
        url: The URL to capture as PDF
        auth_token: Authentication token
        tenant: Tenant subdomain
        branch_id: Branch ID
        wait_for_selector: CSS selector to wait for
        timeout: Maximum time to wait in milliseconds

    Returns:
        PDF content as bytes
    """
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    return loop.run_until_complete(
        _generate_pdf_from_url_async(
            url=url,
            auth_token=auth_token,
            tenant=tenant,
            branch_id=branch_id,
            wait_for_selector=wait_for_selector,
            timeout=timeout,
        )
    )


def generate_pdf_response_from_url(
    url: str,
    filename: str,
    auth_token: str = None,
    tenant: str = None,
    branch_id: str = None,
    wait_for_selector: str = '#printable-report',
) -> HttpResponse:
    """
    Generate PDF from URL and return as HTTP response.

    Args:
        url: The URL to capture as PDF
        filename: Name of the downloaded file (without .pdf extension)
        auth_token: Authentication token
        tenant: Tenant subdomain
        branch_id: Branch ID
        wait_for_selector: CSS selector to wait for

    Returns:
        HttpResponse with PDF content
    """
    pdf_bytes = generate_pdf_from_url(
        url=url,
        auth_token=auth_token,
        tenant=tenant,
        branch_id=branch_id,
        wait_for_selector=wait_for_selector,
    )

    response = HttpResponse(pdf_bytes, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="{filename}.pdf"'

    return response


# ============================================================================
# xhtml2pdf-based PDF Generation (Template-based fallback)
# ============================================================================

def render_to_pdf(template_name: str, context: dict) -> io.BytesIO:
    """
    Render an HTML template to PDF using xhtml2pdf.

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
    Generate a PDF from template and return it as an HTTP response for download.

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
    Generate a PDF from template and return it as an inline HTTP response (view in browser).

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
