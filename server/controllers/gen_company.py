#!/usr/bin/env python3
import sys, json, base64, os
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm, cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, HRFlowable, PageBreak, KeepTogether, Image)
from reportlab.platypus.flowables import Flowable
from io import BytesIO

# ── Cross-platform formal date formatter ─────────────────────────────────────
def ordinal(n):
    if 10 <= n % 100 <= 20:
        suffix = 'th'
    else:
        suffix = {1:'st', 2:'nd', 3:'rd'}.get(n % 10, 'th')
    return f"{n}{suffix}"

ONES_W = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
          'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen',
          'Seventeen','Eighteen','Nineteen']
TENS_W = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety']

def num_words(n):
    if n == 0: return 'Zero'
    if n < 20: return ONES_W[n]
    if n < 100:
        return TENS_W[n//10] + ('-' + ONES_W[n%10] if n%10 else '')
    if n < 1000:
        return ONES_W[n//100] + ' Hundred' + (' ' + num_words(n%100) if n%100 else '')
    return str(n)

def year_words(y):
    if y >= 2000:
        rem = y - 2000
        if rem == 0: return 'Two Thousand'
        return 'Two Thousand ' + num_words(rem)
    return str(y)

def format_date_formal(d):
    """Returns e.g. '2nd day of January, Two Thousand Twenty-Six' """
    months = ['January','February','March','April','May','June',
              'July','August','September','October','November','December']
    return f"{ordinal(d.day)} day of {months[d.month-1]}, {year_words(d.year)}"


NAVY    = colors.HexColor('#0A1628')
NAVY2   = colors.HexColor('#1a2e5a')
ORANGE  = colors.HexColor('#E8622A')
LGRAY   = colors.HexColor('#F5F7FA')
MGRAY   = colors.HexColor('#E5E7EB')
DGRAY   = colors.HexColor('#374151')
BLACK   = colors.HexColor('#111827')
WHITE   = colors.white

W, H = A4
LMARGIN = 2.5*cm
RMARGIN = 2.5*cm

def vsp(h=4): return Spacer(1, h)
def hline(): return HRFlowable(width='100%', thickness=0.5, color=MGRAY, spaceAfter=4, spaceBefore=4)

def make_styles():
    def s(name, **kw): return ParagraphStyle(name, **kw)
    return {
        'cover_title': s('ct', fontSize=18, fontName='Helvetica-Bold', textColor=NAVY,
                         alignment=TA_CENTER, spaceAfter=4),
        'cover_sub':   s('cs', fontSize=10, fontName='Helvetica', textColor=DGRAY,
                         alignment=TA_CENTER, spaceAfter=4),
        'body_bold':   s('bb', fontSize=10, fontName='Helvetica-Bold', textColor=BLACK,
                         spaceAfter=4, leading=14),
        'body':        s('b',  fontSize=10, fontName='Helvetica', textColor=DGRAY,
                         spaceAfter=4, leading=14),
        'body_j':      s('bj', fontSize=10, fontName='Helvetica', textColor=DGRAY,
                         spaceAfter=6, leading=15, alignment=TA_JUSTIFY),
        'clause_head': s('ch', fontSize=10, fontName='Helvetica-Bold', textColor=NAVY2,
                         spaceAfter=4, spaceBefore=8, leading=14),
        'clause_body': s('cb', fontSize=9.5, fontName='Helvetica', textColor=DGRAY,
                         spaceAfter=5, leading=14, alignment=TA_JUSTIFY),
        'section_hd':  s('sh', fontSize=11, fontName='Helvetica-Bold', textColor=WHITE,
                         spaceAfter=0, spaceBefore=0, leading=16),
        'field_label': s('fl', fontSize=8.5, fontName='Helvetica-Bold', textColor=NAVY2,
                         spaceAfter=1),
        'field_val':   s('fv', fontSize=9.5, fontName='Helvetica', textColor=BLACK,
                         spaceAfter=1),
        'center_bold': s('centb', fontSize=11, fontName='Helvetica-Bold', textColor=NAVY,
                         alignment=TA_CENTER, spaceAfter=4),
        'sign_label':  s('sl', fontSize=9, fontName='Helvetica-Bold', textColor=NAVY2,
                         alignment=TA_CENTER),
        'sign_name':   s('sn', fontSize=10, fontName='Helvetica-Bold', textColor=NAVY,
                         alignment=TA_CENTER, spaceAfter=2),
        'schedule_hd': s('sched', fontSize=10, fontName='Helvetica-Bold', textColor=NAVY,
                         spaceAfter=3, spaceBefore=6),
        'small':       s('sm', fontSize=8, fontName='Helvetica', textColor=DGRAY,
                         alignment=TA_CENTER, leading=11),
        'confid':      s('conf', fontSize=9, fontName='Helvetica-BoldOblique', textColor=ORANGE,
                         alignment=TA_RIGHT),
    }

class SectionBar(Flowable):
    def __init__(self, text, width=None):
        Flowable.__init__(self)
        self.text = text
        self.bw = width or (W - LMARGIN - RMARGIN)
        self.height = 10*mm

    def draw(self):
        self.canv.setFillColor(NAVY2)
        self.canv.rect(0, 0, self.bw, self.height, fill=1, stroke=0)
        self.canv.setFillColor(ORANGE)
        self.canv.rect(0, 0, 3*mm, self.height, fill=1, stroke=0)
        self.canv.setFillColor(WHITE)
        self.canv.setFont('Helvetica-Bold', 9)
        self.canv.drawString(5*mm, 3.2*mm, self.text.upper())

def info_table(rows, st):
    data = []
    for label, val in rows:
        data.append([
            Paragraph(label, st['field_label']),
            Paragraph(str(val) if val else '—', st['field_val'])
        ])
    t = Table(data, colWidths=[5.5*cm, 10.5*cm])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), LGRAY),
        ('BACKGROUND', (1,0), (1,-1), WHITE),
        ('GRID',       (0,0), (-1,-1), 0.4, MGRAY),
        ('VALIGN',     (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    return KeepTogether(t)

class PageTemplate:
    def __call__(self, canvas_obj, doc):
        canvas_obj.saveState()
        w, h = A4

        # Footer only (no header — Fix 9)
        canvas_obj.setFillColor(ORANGE)
        canvas_obj.rect(0, 12*mm, w, 0.8*mm, fill=1, stroke=0)
        canvas_obj.setFillColor(colors.HexColor('#6B7280'))
        canvas_obj.setFont('Helvetica', 6.5)
        canvas_obj.drawCentredString(w/2, 7*mm,
            'CONFIDENTIAL  |  Xyzon Innovations Pvt. Ltd.  |  Campus-1A, MGR Main Rd, Perungudi, Chennai 600096')
        canvas_obj.setFillColor(colors.HexColor('#9CA3AF'))
        canvas_obj.setFont('Helvetica', 6.5)
        canvas_obj.drawRightString(w - RMARGIN, 7*mm, f'Page {doc.page}')

        canvas_obj.restoreState()

def build_cover(story, data, st):
    story.append(vsp(2*mm))
    story.append(Paragraph('AGREEMENT', st['cover_title']))
    story.append(hline())
    story.append(vsp(4))

    co_name  = data.get('companyName','Company Name')
    co_type  = data.get('companyType','Private Limited')
    co_addr  = data.get('companyAddress','')
    co_city  = data.get('companyCity','')
    co_state = data.get('companyState','')
    co_pin   = data.get('companyPincode','')
    auth_sig = data.get('authorizedSignatory','Authorized Signatory')
    full_addr= ', '.join(filter(None,[co_addr, co_city, co_state, co_pin]))

    agree_date = data.get('agreementDate','')
    if agree_date:
        try:
            d = datetime.strptime(agree_date, '%Y-%m-%d')
            date_disp = format_date_formal(d)
            date_short = d.strftime('%d %B %Y')
        except:
            date_disp = agree_date
            date_short = agree_date
    else:
        date_disp = format_date_formal(datetime.now())
        date_short = datetime.now().strftime('%d %B %Y')

    intro = (
        f"This agreement is made on this {date_disp} between,"
    )
    story.append(Paragraph(intro, st['body_j']))
    story.append(vsp(4))

    p1 = (
        f"<b>{co_name}</b>, a company incorporated under the Indian Companies Act, 1956 (or as applicable), "
        f"having its registered office located at {full_addr} (herein after referred to as "
        f"\"<b>{co_name}</b>\", which expression shall unless repugnant to the context or meaning thereof "
        f"be deemed to include a reference to its successors and permitted assigns);"
    )
    story.append(Paragraph(p1, st['body_j']))
    story.append(vsp(4))
    story.append(Paragraph('<b>And</b>', st['body_bold']))
    story.append(vsp(4))

    p2 = (
        "<b>Xyzon Innovations Private Limited</b>, a Company incorporated under the Companies Act having "
        "its registered office located at Campus-1A, MGR Main Rd, Kodandarama Nagar, Perungudi, Chennai, "
        "Tamil Nadu 600096 (herein after referred to as \"<b>Xyzon Innovations</b>\" which expression shall "
        "unless repugnant to the context or meaning thereof be deemed to include a reference to its "
        "successors and permitted assigns);"
    )
    story.append(Paragraph(p2, st['body_j']))
    story.append(vsp(4))

    story.append(Paragraph(
        f"<b>{co_name}</b> and <b>Xyzon Innovations</b> shall herein after be individually referred to as "
        f"a \"<b>Party</b>\" and collectively as the \"<b>Parties</b>\".",
        st['body_j']))
    story.append(vsp(3))

    # Recitals
    story.append(SectionBar('RECITALS'))
    story.append(vsp(4))

    event_desc = data.get('eventDescription','events and programs organized by the First Party')
    scope_list = data.get('collaborationScope',[])
    scope_str  = ', '.join(scope_list) if scope_list else 'technology services and training programs'

    rec_items = [
        ("(A)", f"<b>{co_name}</b> is engaged in its business operations and is desirous of availing the "
         f"services of Xyzon Innovations for {event_desc}. Xyzon Innovations is engaged in the business "
         f"of rendering technology services, training programs, platform services, and related offerings "
         f"through its various channels and platforms."),
        ("(B)", f"The Parties are entering into this Agreement in order to record the terms and conditions "
         f"based on which Xyzon Innovations shall facilitate {scope_str} for <b>{co_name}</b> "
         f"and other matters in connection therewith."),
    ]
    for lbl, txt in rec_items:
        row = Table([[Paragraph(f'<b>{lbl}</b>', st['body_bold']),
                      Paragraph(txt, st['clause_body'])]],
                    colWidths=[1.2*cm, 14.3*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),2),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)

    story.append(vsp(3))
    story.append(Paragraph(
        "<b>Now Therefore, in consideration of the mutual promises and agreements of the Parties herein "
        "expressed, the Parties, intending to be legally bound, hereby agree as follows:</b>",
        st['body_j']))
    story.append(PageBreak())

def build_definitions(story, data, st):
    story.append(SectionBar('1. DEFINITIONS'))
    story.append(vsp(4))

    co_name = data.get('companyName','Company Name')
    defs = [
        ('"Confidential Information"',
         'shall include, but is not limited to inventions, ideas, concepts, know-how, techniques, processes, '
         'designs, specifications, drawings, data, Intellectual Property Rights, computer software, methods, '
         'procedures, reports, and all other technical and business information in oral, written, electronic, '
         'or digital form that is disclosed by either Party under this Agreement;'),
        ('"Intellectual Property Rights"',
         'shall mean all rights and interests, vested or arising out of any industrial or intellectual property, '
         'whether protected at common law or under statute, including copyrights, designs, trademarks, trade-names, '
         'know-how, business names, logos, processes, developments, licenses, trade secrets, and any other knowledge '
         'of any nature whatsoever throughout the world;'),
        ('"Losses"',
         'means all liabilities, obligations, losses, damages, penalties, actions, judgments, suits, proceedings, '
         'costs, expenses and disbursements of any kind or nature whatsoever;'),
        ('"Services"',
         f'shall mean all services to be provided by Xyzon Innovations to {co_name} as contemplated under '
         f'this Agreement including but not limited to the scope of collaboration mentioned herein;'),
        ('"Term"',
         f'shall mean the period of {data.get("duration","12")} months from the Signing Date unless extended '
         f'or terminated earlier in accordance with this Agreement;'),
    ]
    for term, defn in defs:
        row = Table([[Paragraph(f'<b>{term}</b>', st['clause_body']),
                      Paragraph(defn, st['clause_body'])]],
                    colWidths=[5*cm, 10.5*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),2),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),4),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0),
                                  ('LINEBELOW',(0,0),(-1,-1),0.3,MGRAY)]))
        story.append(row)
    story.append(vsp(6))

def build_clauses(story, data, st):
    co_name    = data.get('companyName','First Party')
    duration   = data.get('duration','12')
    commission = data.get('commissionRate','10%')
    payment_t  = data.get('paymentTerms','As per invoice')
    exclusivity= data.get('exclusivity','Non-exclusive')
    scope_list = data.get('collaborationScope',[])
    event_desc = data.get('eventDescription','')
    agree_date = data.get('agreementDate','')
    try:
        date_disp = datetime.strptime(agree_date,'%Y-%m-%d').strftime('%d %B %Y') if agree_date else datetime.now().strftime('%d %B %Y')
    except:
        date_disp = datetime.now().strftime('%d %B %Y')

    # Clause 2
    story.append(SectionBar('2. APPOINTMENT & SERVICES'))
    story.append(vsp(4))
    cl2 = [
        ("2.1", f"<b>{co_name}</b> hereby appoints Xyzon Innovations for providing the agreed Services. "
         f"Xyzon Innovations hereby agrees and undertakes that it shall render the Services through its "
         f"platforms, networks, and personnel in a professional and competent manner."),
        ("2.2", f"The appointment of Xyzon Innovations is made hereunder on a <b>{exclusivity}</b> basis. "
         f"{'Accordingly, ' + co_name + ' shall not engage any person for providing services similar to the Services without prior written consent of Xyzon Innovations.' if exclusivity == 'Exclusive' else 'Both Parties retain the right to engage other service providers for similar services.'}"),
    ]
    for num, text in cl2:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[1.2*cm, 14.3*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)
    story.append(vsp(4))

    # Clause 3
    story.append(SectionBar('3. RESPONSIBILITY OF FIRST PARTY'))
    story.append(vsp(4))
    story.append(Paragraph(f'<b>3.1</b>  <b>{co_name}</b> shall:', st['clause_body']))
    resp_items = [
        ("(a)", f"notify Xyzon Innovations of all requirements, discounts, schemes and benefits at least "
         f"3 (three) business days prior to such requirement becoming effective;"),
        ("(b)", "obtain all necessary approvals, permissions, licenses, no-objections and clearances from "
         "relevant governmental authorities as may be required, at its sole expense;"),
        ("(c)", "comply with all laws applicable to its operations in all respects;"),
        ("(d)", f"immediately notify Xyzon Innovations if it discontinues or modifies any aspects of the "
         f"engagement or services;"),
        ("(e)", "ensure safety and compliance throughout the engagement and be solely responsible for any "
         "loss, damage or injury caused to customers or third parties;"),
        ("(f)", "provide such information as Xyzon Innovations reasonably requests and cooperate fully "
         "to give effect to the provisions of this Agreement;"),
        ("(g)", "reimburse the full cost and expense of any loss, damage or injury caused to property "
         "or personnel made available by Xyzon Innovations for the purpose of the engagement."),
    ]
    for lbl, txt in resp_items:
        row = Table([[Paragraph(f'<b>{lbl}</b>', st['clause_body']),
                      Paragraph(txt, st['clause_body'])]],
                    colWidths=[1*cm, 14.5*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),2),
                                  ('LEFTPADDING',(0,0),(-1,-1),8),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)
    story.append(vsp(4))

    # Clause 4
    story.append(SectionBar('4. RESPONSIBILITY OF XYZON INNOVATIONS'))
    story.append(vsp(4))
    story.append(Paragraph(
        '<b>4.1</b>  Xyzon Innovations shall render all agreed Services in a professional and competent manner, '
        'maintaining the highest standards of quality, confidentiality, and compliance with applicable laws.',
        st['clause_body']))
    story.append(vsp(4))

    # Clause 5
    story.append(SectionBar('5. REPRESENTATIONS & WARRANTIES'))
    story.append(vsp(4))
    war_items = [
        ("5.1", "It is duly organized, validly constituted under the laws applicable to it and is in good "
         "standing and that it has full authority and necessary approvals as required under law, contract "
         "and its charter documents to enter into this Agreement and to perform its obligations hereunder;"),
        ("5.2", "The execution and delivery of this Agreement and the performance by it of its obligations "
         "have been duly and validly authorized by all necessary corporate action. This Agreement constitutes "
         "legal, valid, and binding obligation of such Party, enforceable in accordance with the terms hereof."),
    ]
    story.append(Paragraph('Each Party represents and warrants to the other that:', st['clause_body']))
    for num, text in war_items:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[1.2*cm, 14.3*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)
    story.append(vsp(2))

    # Clause 6
    story.append(SectionBar('6. CONSIDERATION & PAYMENT TERMS'))
    story.append(vsp(4))
    pay_items = [
        ("6.1", f"Xyzon Innovations will charge a service/commission fee of <b>{commission}</b> as "
         f"consideration towards provision of Services (\"Commission Fee\")."),
        ("6.2", "Xyzon Innovations is entitled to charge a booking / platform fee to customers transacting "
         "on its platforms, where applicable."),
        ("6.3", f"Payment Terms: <b>{payment_t}</b>. Upon completion of the agreed services, Xyzon Innovations "
         f"shall raise an invoice on {co_name} for the amount of Consideration. {co_name} shall make "
         f"payment within the agreed timeline post deduction of applicable taxes."),
    ]
    for num, text in pay_items:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[1.2*cm, 14.3*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)
    story.append(vsp(4))

    # Clause 7
    story.append(SectionBar('7. MATERIAL CHANGES & CANCELLATION'))
    story.append(vsp(4))
    story.append(Paragraph(
        f'<b>7.1</b>  If due to any reason whatsoever (other than due to a force majeure event), '
        f'the engagement is cancelled or materially changed, Xyzon Innovations shall be entitled to '
        f'charge a cancellation charge as mutually agreed, and is entitled to process refunds to '
        f'customers if applicable.',
        st['clause_body']))
    story.append(Paragraph(
        f'<b>7.2</b>  In the event any refund is required to be processed where revenue has already been '
        f'remitted to {co_name}, {co_name} shall remit the equivalent Refund Amount to Xyzon Innovations '
        f'within 7 (seven) days of being notified.',
        st['clause_body']))
    story.append(vsp(4))

    # Clause 8
    story.append(SectionBar('8. LIMITATION OF LIABILITY'))
    story.append(vsp(4))
    story.append(Paragraph(
        '<b>8.1</b>  In no event shall Xyzon Innovations, nor any employee, officer, affiliate, director, '
        'shareholder, agent or subcontractor acting on behalf of Xyzon Innovations be liable to any third '
        'party for any direct, indirect, incidental, special, punitive, or consequential damages, or lost '
        'profits, earnings, or business opportunities, even if advised of the possibility thereof, resulting '
        'directly or indirectly from the performance of this Agreement.',
        st['clause_body']))
    story.append(vsp(4))

    # Clause 9
    story.append(SectionBar('9. INTELLECTUAL PROPERTY RIGHTS'))
    story.append(vsp(4))
    ip_items = [
        ("9.1", "Each Party agrees and acknowledges that all the copyrights, trademarks, proprietary and/or "
         "licensed software, service marks and trade secrets of each Party shall always belong to such "
         "respective Party."),
        ("9.2", "A Party shall be permitted to display the name and/or trademark of the other Party solely "
         "on advertisements, promotional material or collaterals relating to the engagement and for no other "
         "purpose without prior written consent."),
        ("9.3", "Nothing stated herein shall constitute an agreement to transfer, assign or license any "
         "Intellectual Property of any Party to the other Party."),
    ]
    for num, text in ip_items:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[1.2*cm, 14.3*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)
    story.append(vsp(4))

    # Clause 10
    story.append(SectionBar('10. TERM, BREACH & TERMINATION'))
    story.append(vsp(4))
    term_items = [
        ("10.1", f"Unless extended mutually in writing by the Parties, this Agreement shall be valid for "
         f"<b>{duration} months</b> from the Signing Date ({date_disp}) or until completion of payment "
         f"obligations of both the Parties, whichever is later."),
        ("10.2", "A Party may terminate this Agreement immediately by notice, if despite notice of breach "
         "from the non-defaulting Party, the defaulting Party has not cured the breach within a period of "
         "10 (ten) days of being notified of the breach."),
        ("10.3", "Xyzon Innovations may terminate this Agreement without notice and without any liability "
         "at any time in case of any damage and/or threatened damage to its goodwill and/or business reputation."),
        ("10.4", "Either Party may terminate this Agreement at any time by providing the other Party with "
         "a thirty (30) days' prior written notice."),
        ("10.5", "Termination of this Agreement shall be without prejudice to any rights accrued by Parties "
         "prior to termination hereof."),
    ]
    for num, text in term_items:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[1.2*cm, 14.3*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)
    story.append(vsp(2))

    # Clauses 11-16
    remaining = [
        ('11. INDEMNITY & LIABILITY',
         '<b>11.1</b>  Each Party agrees to indemnify and hold harmless the other for any losses caused '
         'due to any breach of the representations, warranties and covenants of such Party. No Party shall '
         'be liable for any losses of the other Party that are indirect or remote. This Clause shall survive '
         'and continue even after the termination of this Agreement.'),
        ('12. CONFIDENTIALITY',
         'In connection with this Agreement, the Parties may exchange proprietary / confidential information. '
         'Each Party agrees during the Term to: (i) only disclose Confidential Information to its employees '
         'on a need-to-know basis; (ii) not disclose any Confidential Information to any person without prior '
         'written consent of the disclosing Party. This obligation shall survive and continue even after the '
         'termination of this Agreement.'),
        ('13. FORCE MAJEURE',
         'Neither Party will be liable for failure to perform obligations directly as a consequence of an '
         'unforeseeable event beyond the reasonable control of the affected Party, such as an act of God, '
         'natural disasters, riots, warfare, change in law, government restrictions, lockdowns, epidemic, '
         'pandemic, or any event of like nature ("Force Majeure"). If Force Majeure continues for 30 days, '
         'the affected Party may terminate this Agreement by written notice.'),
        ('14. TAXES',
         'Each Party shall be responsible for payment of its respective income tax(es) or other applicable '
         'tax(es), including GST if applicable, as per applicable tax laws. As per GST regulations, Xyzon '
         'Innovations shall collect tax at source (TCS) where applicable. The term "GST" shall include CGST, '
         'SGST/UTGST, IGST, Cess and any other taxes levied under GST-related legislation in India.'),
        ('15. GOVERNING LAW & DISPUTE RESOLUTION',
         'The terms of this Agreement shall be construed and interpreted in accordance with the laws of India. '
         'Any disputes arising out of or in connection with this Agreement shall be referred to arbitration '
         'of a sole arbitrator mutually appointed by the Parties under the Arbitration and Conciliation Act, '
         '1996. The place of Arbitration shall be Chennai and the language shall be English. The courts of '
         'Chennai shall have exclusive jurisdiction to enforce the arbitral award.'),
        ('16. AMENDMENTS & ENTIRE UNDERSTANDING',
         'No modification of this Agreement shall be binding upon the Parties unless in writing and signed '
         'by an authorised representative of each Party. This Agreement contains the entire arrangement, '
         'agreement and understanding of the Parties relating to the subject matter and shall supersede all '
         'prior agreements executed between the Parties.'),
    ]
    for title, body in remaining:
        story.append(SectionBar(title))
        story.append(vsp(4))
        story.append(Paragraph(body, st['clause_body']))
        story.append(vsp(4))

def build_schedules(story, data, st):
    story.append(PageBreak())
    story.append(SectionBar('SCHEDULE 1 — PARTICULARS OF THE FIRST PARTY'))
    story.append(vsp(6))

    co_name  = data.get('companyName','')
    co_type  = data.get('companyType','')
    co_addr  = ', '.join(filter(None,[data.get('companyAddress',''),data.get('companyCity',''),
                                      data.get('companyState',''),data.get('companyPincode','')]))
    auth_sig = data.get('authorizedSignatory','')
    auth_des = data.get('signatoryDesignation','')
    gst      = data.get('gstNumber','')
    pan      = data.get('panNumber','')
    bank_nm  = data.get('bankAccountName','')
    bank_br  = data.get('bankName','')
    acc_no   = data.get('accountNumber','')
    ifsc     = data.get('ifscCode','')
    email    = data.get('companyEmail','')
    phone    = data.get('companyPhone','')

    rows1 = [
        ('Name of Company / Proprietor', co_name),
        ('Type of Company', co_type),
        ('Registered Office Address', co_addr),
        ('Name of Authorized Signatory', auth_sig),
        ('Designation', auth_des),
        ('Phone', phone),
        ('Email', email),
        ('GST Number', gst),
        ('PAN Number', pan),
        ('Bank Account Name', bank_nm),
        ('Bank Name & Branch', bank_br),
        ('Account Number', acc_no),
        ('IFSC Code', ifsc),
    ]
    story.append(info_table(rows1, st))
    story.append(vsp(5))

    story.append(SectionBar('SCHEDULE 2 — COMMERCIAL ARRANGEMENT'))
    story.append(vsp(6))

    agree_date = data.get('agreementDate','')
    try:
        date_disp = datetime.strptime(agree_date,'%Y-%m-%d').strftime('%d %B %Y') if agree_date else '—'
    except:
        date_disp = '—'

    scope_list = data.get('collaborationScope',[])

    rows2 = [
        ('Agreement Date', date_disp),
        ('Term', f"{data.get('duration','12')} months or until completion of payment obligations"),
        ('Scope of Collaboration', ', '.join(scope_list) if scope_list else '—'),
        ('Event / Service Description', data.get('eventDescription','') or '—'),
        ('Commission / Service Fee', data.get('commissionRate','10%')),
        ('Payment Terms', data.get('paymentTerms','As per invoice')),
        ('Exclusivity', data.get('exclusivity','Non-exclusive')),
        ('Cancellation Charge', data.get('cancellationCharge','NA')),
        ('Additional Terms', data.get('additionalTerms','') or 'Nil'),
    ]
    story.append(info_table(rows2, st))
    story.append(vsp(5))

    # Notices
    story.append(Paragraph('<b>Notices:</b>', st['schedule_hd']))
    story.append(Paragraph(
        'Any notices required or permitted under this Agreement shall be in writing delivered in person '
        'or via email (in PDF format) properly addressed as follows:',
        st['clause_body']))

    sig_phone = data.get('signatoryPhone','')
    sig_email = data.get('signatoryEmail','')
    co_addr_s = ', '.join(filter(None,[data.get('companyAddress',''),data.get('companyCity',''),data.get('companyState','')]))

    notice_data = [
        [Paragraph('<b>In the case of notices to First Party:</b>', st['field_label']),
         Paragraph('<b>In the case of notices to Xyzon Innovations:</b>', st['field_label'])],
        [Paragraph(f'Attention: {auth_sig}', st['field_val']),
         Paragraph('Attention: Authorized Signatory', st['field_val'])],
        [Paragraph(f'E-mail: {sig_email or email}', st['field_val']),
         Paragraph('E-mail: xyzoninnovations@gmail.com', st['field_val'])],
        [Paragraph(f'Address: {co_addr_s}', st['field_val']),
         Paragraph('Address: Campus-1A, MGR Main Rd, Kodandarama Nagar, Perungudi, Chennai, Tamil Nadu 600096', st['field_val'])],
    ]
    nt = Table(notice_data, colWidths=[8*cm, 8*cm])
    nt.setStyle(TableStyle([
        ('BOX',(0,0),(0,-1),0.5,MGRAY),
        ('BOX',(1,0),(1,-1),0.5,MGRAY),
        ('BACKGROUND',(0,0),(1,0),LGRAY),
        ('TOPPADDING',(0,0),(-1,-1),4),
        ('BOTTOMPADDING',(0,0),(-1,-1),4),
        ('LEFTPADDING',(0,0),(-1,-1),6),
        ('RIGHTPADDING',(0,0),(-1,-1),6),
        ('VALIGN',(0,0),(-1,-1),'TOP'),
        ('LINEBELOW',(0,0),(1,0),0.5,MGRAY),
    ]))
    story.append(nt)
    story.append(PageBreak())
def build_signatures(story, data, st):
    story.append(SectionBar('IN WITNESS WHEREOF'))
    story.append(vsp(6))
    story.append(Paragraph(
        "The authorized representative of the parties hereto have set their respective hands on "
        "these presents on the date, month and year first hereinabove written.",
        st['body_j']))
    story.append(vsp(6))

    co_name  = data.get('companyName','Company Name')
    auth_sig = data.get('authorizedSignatory','')
    auth_des = data.get('signatoryDesignation','Authorized Signatory')
    sig_b64  = data.get('partySignature','')
    co_addr  = ', '.join(filter(None,[data.get('companyAddress',''),data.get('companyCity',''),
                                      data.get('companyState',''),data.get('companyPincode','')]))
    co_email = data.get('companyEmail','')
    agree_date = data.get('agreementDate','')
    try:
        date_disp = datetime.strptime(agree_date,'%Y-%m-%d').strftime('%d %B %Y') if agree_date else datetime.now().strftime('%d %B %Y')
    except:
        date_disp = datetime.now().strftime('%d %B %Y')

    sn = ParagraphStyle('sn2', fontSize=10, fontName='Helvetica-Bold', textColor=NAVY, alignment=TA_CENTER, spaceAfter=2)
    sc = ParagraphStyle('sc2', fontSize=8.5, fontName='Helvetica', textColor=DGRAY, alignment=TA_CENTER, leading=12)
    so = ParagraphStyle('so2', fontSize=7.5, fontName='Helvetica', textColor=colors.HexColor('#9CA3AF'), alignment=TA_CENTER, leading=11)

    # ── First Party (Company) ─────────────────────────────────────────────────
    fp_items = [Paragraph(f'<b>For {co_name}</b>', sn), Spacer(1,4)]
    fp_items.append(Table([[Paragraph(
        'COMPANY SEAL / STAMP',
        ParagraphStyle('fseal', fontSize=7, fontName='Helvetica', textColor=colors.HexColor('#c0ccdd'),
                        alignment=TA_CENTER, leading=10)
    )]], colWidths=[5.5*cm],
    style=TableStyle([
        ('BOX',(0,0),(0,0),0.6,colors.HexColor('#c8d6ea')),
        ('TOPPADDING',(0,0),(0,0),22),('BOTTOMPADDING',(0,0),(0,0),22),
        ('LEFTPADDING',(0,0),(0,0),8),('RIGHTPADDING',(0,0),(0,0),8),
        ('ALIGN',(0,0),(0,0),'CENTER'),
        ('VALIGN',(0,0),(0,0),'MIDDLE'),
    ])))
    if sig_b64:
        try:
            raw = sig_b64.split(',',1)[-1]
            img = Image(BytesIO(base64.b64decode(raw)), width=5.5*cm, height=1.8*cm)
            img.hAlign = 'CENTER'
            fp_items.append(Spacer(1,4))
            fp_items.append(img)
        except:
            fp_items.append(Spacer(1,1.8*cm))
    else:
        fp_items.append(Spacer(1,1.8*cm))
    fp_items += [
        HRFlowable(width='80%', thickness=0.5, color=NAVY2),
        Spacer(1,3),
        Paragraph(f'<b>{auth_sig}</b>' if auth_sig else '_________________________', sn),
        Paragraph(auth_des, sc),
        Paragraph(co_name, sc),
        Spacer(1,4),
        Paragraph(f'<b>Date:</b> {date_disp}', sc),
        Spacer(1,6),
        Paragraph(co_addr, so),
        Paragraph(co_email, so),
        Paragraph(data.get('gstNumber',''), so),
    ]

    # ── Second Party (Xyzon) ──────────────────────────────────────────────────
    sp_items = [Paragraph('<b>For Xyzon Innovations Private Limited</b>', sn), Spacer(1,4)]
    sp_items.append(Table([[Paragraph(
        'COMPANY SEAL / STAMP',
        ParagraphStyle('xseal', fontSize=7, fontName='Helvetica', textColor=colors.HexColor('#c0ccdd'),
                        alignment=TA_CENTER, leading=10)
    )]], colWidths=[5.5*cm],
    style=TableStyle([
        ('BOX',(0,0),(0,0),0.6,colors.HexColor('#f4c5ad')),
        ('TOPPADDING',(0,0),(0,0),22),('BOTTOMPADDING',(0,0),(0,0),22),
        ('LEFTPADDING',(0,0),(0,0),8),('RIGHTPADDING',(0,0),(0,0),8),
        ('ALIGN',(0,0),(0,0),'CENTER'),
        ('VALIGN',(0,0),(0,0),'MIDDLE'),
    ])))
    sp_items += [
        Spacer(1, 1.8*cm),
        HRFlowable(width='80%', thickness=0.5, color=ORANGE),
        Spacer(1,3),
        Paragraph('<b>Authorized Signatory</b>', sn),
        Paragraph('Director / Chief Executive Officer', sc),
        Paragraph('Xyzon Innovations Private Limited', sc),
        Spacer(1,4),
        Paragraph(f'<b>Date:</b> {date_disp}', sc),
        Spacer(1,6),
        Paragraph('Campus-1A, MGR Main Rd, Kodandarama Nagar,', so),
        Paragraph('Perungudi, Chennai, Tamil Nadu 600096', so),
        Paragraph('xyzoninnovations@gmail.com  |  GST: 33AAACX5763A1ZM', so),
    ]

    sig_table = Table([[fp_items, sp_items]], colWidths=[8*cm, 8*cm])
    sig_table.setStyle(TableStyle([
        ('BOX',(0,0),(0,0),0.8,NAVY2),
        ('BOX',(1,0),(1,0),0.8,ORANGE),
        ('BACKGROUND',(0,0),(0,0),LGRAY),
        ('BACKGROUND',(1,0),(1,0),colors.HexColor('#fff8f5')),
        ('TOPPADDING',(0,0),(-1,-1),14),
        ('BOTTOMPADDING',(0,0),(-1,-1),14),
        ('LEFTPADDING',(0,0),(-1,-1),10),
        ('RIGHTPADDING',(0,0),(-1,-1),10),
        ('VALIGN',(0,0),(-1,-1),'TOP'),
        ('ALIGN',(0,0),(-1,-1),'CENTER'),
    ]))
    sig_table.hAlign = 'CENTER'
    story.append(sig_table)
    story.append(vsp(8))

    # ── Witnesses ─────────────────────────────────────────────────────────────
    story.append(SectionBar('WITNESSES'))
    story.append(vsp(6))

    witnesses = data.get('witnesses', [])

    ws = ParagraphStyle('ws', fontSize=8.5, fontName='Helvetica', textColor=DGRAY, leading=12)
    wb = ParagraphStyle('wb', fontSize=9, fontName='Helvetica-Bold', textColor=NAVY, leading=13)

    def wit_col(name, addr, phone):
        return [
            Paragraph('<b>Witness Name:</b>', ws),
            Paragraph(name if name else '______________________________', wb),
            Spacer(1, 22),
            HRFlowable(width='90%', thickness=0.5, color=NAVY2),
            Spacer(1, 3),
            Paragraph('(Signature)', ParagraphStyle(
                'wsig',
                fontSize=7.5,
                fontName='Helvetica',
                textColor=colors.HexColor('#9CA3AF'),
                alignment=TA_CENTER
            )),
            Spacer(1, 8),
            Paragraph(f'<b>Address:</b> {addr if addr else "________________________________"}', ws),
            Spacer(1, 4),
            Paragraph(f'<b>Phone:</b> {("+91 " + phone) if phone else "________________________________"}', ws),
        ]

    if not witnesses:
        witnesses = [{'name':'','address':'','phone':''}]

    # Render in pairs
    for pair_start in range(0, len(witnesses), 2):

        pair = witnesses[pair_start:pair_start+2]

        if len(pair) == 1:
            pair.append({'name':'','address':'','phone':''})

        left_data = wit_col(
            pair[0].get('name',''),
            pair[0].get('address',''),
            pair[0].get('phone','')
        )

        right_data = wit_col(
            pair[1].get('name',''),
            pair[1].get('address',''),
            pair[1].get('phone','')
        )

        wt = Table(
            [[left_data, right_data]],
            colWidths=[8*cm, 8*cm]
        )

        wt.setStyle(TableStyle([
            ('BOX',(0,0),(0,0),0.5,MGRAY),
            ('BOX',(1,0),(1,0),0.5,MGRAY),
            ('TOPPADDING',(0,0),(-1,-1),12),
            ('BOTTOMPADDING',(0,0),(-1,-1),12),
            ('LEFTPADDING',(0,0),(-1,-1),10),
            ('RIGHTPADDING',(0,0),(-1,-1),10),
            ('VALIGN',(0,0),(-1,-1),'TOP'),
        ]))

        story.append(wt)

        if pair_start + 2 < len(witnesses):
            story.append(vsp(8))


def generate(data_path, out_path):
    with open(data_path) as f:
        data = json.load(f)

    doc = SimpleDocTemplate(
        out_path, pagesize=A4,
        leftMargin=LMARGIN, rightMargin=RMARGIN,
        topMargin=1.5*cm, bottomMargin=2.5*cm,
        title=f"Agreement – {data.get('companyName','')} & Xyzon Innovations",
        author='Xyzon Innovations Private Limited'
    )

    pt = PageTemplate()
    story = []
    st = make_styles()

    build_cover(story, data, st)
    build_definitions(story, data, st)
    build_clauses(story, data, st)
    build_schedules(story, data, st)
    build_signatures(story, data, st)

    doc.build(story, onFirstPage=pt, onLaterPages=pt)
    print(f"Company Agreement generated: {out_path}")

if __name__ == '__main__':
    generate(sys.argv[1], sys.argv[2])
