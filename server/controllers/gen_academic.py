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
from reportlab.pdfgen import canvas
from io import BytesIO

# ── Brand Colors ──────────────────────────────────────────────────────────────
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

# ── Number-to-words helper ────────────────────────────────────────────────────
ONES = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
        'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen',
        'Seventeen','Eighteen','Nineteen']
TENS = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety']
def num_to_words(n):
    n = int(n)
    if n == 0: return 'Zero'
    if n < 20: return ONES[n]
    if n < 100: return TENS[n//10] + (' ' + ONES[n%10] if n%10 else '')
    if n < 1000: return ONES[n//100] + ' Hundred' + (' ' + num_to_words(n%100) if n%100 else '')
    return str(n)

def date_to_words(date_str):
    try:
        d = datetime.strptime(date_str, '%Y-%m-%d')
        day = num_to_words(d.day)
        months = ['','January','February','March','April','May','June',
                  'July','August','September','October','November','December']
        year_parts = str(d.year)
        # e.g. "Two Thousand Twenty-Six"
        y = int(year_parts)
        thou = num_to_words(y // 1000) + ' Thousand'
        rem = y % 1000
        year_words = thou + (' ' + num_to_words(rem) if rem else '')
        return f"{day} day of {months[d.month]} {year_words} ({d.strftime('%d.%m.%Y')})"
    except:
        return date_str

# ── Styles ────────────────────────────────────────────────────────────────────
def make_styles():
    base = getSampleStyleSheet()
    def s(name, **kw):
        return ParagraphStyle(name, **kw)

    return {
        'cover_title': s('ct', fontSize=20, fontName='Helvetica-Bold',
                         textColor=NAVY, alignment=TA_CENTER, spaceAfter=6),
        'cover_sub':   s('cs', fontSize=11, fontName='Helvetica',
                         textColor=DGRAY, alignment=TA_CENTER, spaceAfter=4),
        'cover_party': s('cp', fontSize=13, fontName='Helvetica-Bold',
                         textColor=NAVY2, alignment=TA_CENTER, spaceAfter=2),
        'cover_dept':  s('cd', fontSize=10, fontName='Helvetica',
                         textColor=DGRAY, alignment=TA_CENTER, spaceAfter=2),
        'body_bold':   s('bb', fontSize=10, fontName='Helvetica-Bold',
                         textColor=BLACK, spaceAfter=4, leading=14),
        'body':        s('b',  fontSize=10, fontName='Helvetica',
                         textColor=DGRAY, spaceAfter=4, leading=14),
        'body_j':      s('bj', fontSize=10, fontName='Helvetica',
                         textColor=DGRAY, spaceAfter=6, leading=15, alignment=TA_JUSTIFY),
        'clause_head': s('ch', fontSize=10, fontName='Helvetica-Bold',
                         textColor=NAVY2, spaceAfter=4, spaceBefore=8, leading=14),
        'clause_body': s('cb', fontSize=9.5, fontName='Helvetica',
                         textColor=DGRAY, spaceAfter=5, leading=14, alignment=TA_JUSTIFY,
                         leftIndent=0),
        'bullet':      s('bu', fontSize=9.5, fontName='Helvetica',
                         textColor=DGRAY, spaceAfter=4, leading=14, alignment=TA_JUSTIFY,
                         leftIndent=12, bulletIndent=0),
        'section_hd':  s('sh', fontSize=11, fontName='Helvetica-Bold',
                         textColor=WHITE, spaceAfter=0, spaceBefore=0, leading=16),
        'field_label': s('fl', fontSize=8.5, fontName='Helvetica-Bold',
                         textColor=NAVY2, spaceAfter=1),
        'field_val':   s('fv', fontSize=9.5, fontName='Helvetica',
                         textColor=BLACK, spaceAfter=1),
        'center_bold': s('centb', fontSize=11, fontName='Helvetica-Bold',
                         textColor=NAVY, alignment=TA_CENTER, spaceAfter=4),
        'small_gray':  s('sg', fontSize=8, fontName='Helvetica',
                         textColor=colors.HexColor('#9CA3AF'), alignment=TA_CENTER),
        'sign_label':  s('sl', fontSize=9, fontName='Helvetica-Bold',
                         textColor=NAVY2, alignment=TA_CENTER),
        'sign_name':   s('sn', fontSize=10, fontName='Helvetica-Bold',
                         textColor=NAVY, alignment=TA_CENTER, spaceAfter=2),
        'schedule_hd': s('sched', fontSize=10, fontName='Helvetica-Bold',
                         textColor=NAVY, spaceAfter=3, spaceBefore=6),
        'right_small': s('rs', fontSize=8.5, fontName='Helvetica',
                         textColor=DGRAY, alignment=TA_RIGHT),
    }

# ── Page template ─────────────────────────────────────────────────────────────
class PageTemplate:
    def __init__(self, doc_title="MEMORANDUM OF UNDERSTANDING"):
        self.doc_title = doc_title

    def __call__(self, canvas_obj, doc):
        canvas_obj.saveState()
        w, h = A4

        # Footer only (no header)
        canvas_obj.setFillColor(ORANGE)
        canvas_obj.rect(0, 12*mm, w, 0.8*mm, fill=1, stroke=0)
        canvas_obj.setFillColor(colors.HexColor('#6B7280'))
        canvas_obj.setFont('Helvetica', 6.5)
        canvas_obj.drawCentredString(w/2, 7*mm,
            'CONFIDENTIAL  |  Xyzon Innovations Pvt. Ltd.  |  Campus-1A, MGR Main Rd, Perungudi, Chennai 600096  |  xyzon.in')
        canvas_obj.setFillColor(colors.HexColor('#9CA3AF'))
        canvas_obj.setFont('Helvetica', 6.5)
        canvas_obj.drawRightString(w - RMARGIN, 7*mm, f'Page {doc.page}')

        canvas_obj.restoreState()

# ── Section header bar ────────────────────────────────────────────────────────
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

# ── Info table (label/value pairs) ───────────────────────────────────────────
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

def hline():
    return HRFlowable(width='100%', thickness=0.5, color=MGRAY, spaceAfter=4, spaceBefore=4)

def vsp(h=4):
    return Spacer(1, h)

def scale_image(img, max_w, max_h):
    iw, ih = img.imageWidth, img.imageHeight
    ratio = min(max_w / iw, max_h / ih, 1)
    img.drawWidth = iw * ratio
    img.drawHeight = ih * ratio
    img.hAlign = 'CENTER'
    return img

# ── COVER PAGE ────────────────────────────────────────────────────────────────
def build_cover(story, data, st):
    """Cover page matching template: logos top, MEMORANDUM OF UNDERSTANDING, BETWEEN, party names"""
    import base64, os
    from io import BytesIO

    pg_w = A4[0]

    # ── College logo (left) ─────────────────────────────────────────────────
    college_logo_b64 = data.get('collegeLogoBase64', '')
    xyzon_logo_path  = os.path.join(os.path.dirname(__file__), 'xyzon_logo.jpeg')

    college_name  = data.get('collegeName', 'College Name')
    dept_name     = data.get('departmentName', 'Department Name')
    mou_date      = data.get('mouDate', '')
    try:
        date_disp = datetime.strptime(mou_date, '%Y-%m-%d').strftime('%d %B %Y') if mou_date else datetime.now().strftime('%d %B %Y')
    except:
        date_disp = datetime.now().strftime('%d %B %Y')

    # Title
    story.append(vsp(20*mm))
    title_sty = ParagraphStyle('cov_title', fontSize=22, fontName='Helvetica-Bold',
                                textColor=colors.HexColor('#1a3a8a'), alignment=TA_CENTER,
                                spaceAfter=6, leading=28)
    story.append(Paragraph('MEMORANDUM OF', title_sty))
    story.append(Paragraph('UNDERSTANDING (MoU)', title_sty))
    story.append(vsp(18*mm))

    # BETWEEN
    story.append(Paragraph('BETWEEN', ParagraphStyle('btw', fontSize=13, fontName='Helvetica',
                                                       textColor=DGRAY, alignment=TA_CENTER, spaceAfter=12)))
    story.append(vsp(8*mm))

    # ── First party: logo + dept + college ──────────────────────────────────
    p1_logo = None
    if college_logo_b64:
        try:
            raw = college_logo_b64.split(',', 1)[-1]
            p1_logo = Image(BytesIO(base64.b64decode(raw)))
        except:
            p1_logo = None

    if p1_logo:
        p1_logo = scale_image(p1_logo, 4*cm, 4*cm)
        story.append(p1_logo)
        story.append(vsp(4))

    dept_sty = ParagraphStyle('dept', fontSize=13, fontName='Helvetica-Bold',
                               textColor=NAVY, alignment=TA_CENTER, spaceAfter=4, leading=16)
    coll_sty = ParagraphStyle('coll', fontSize=14, fontName='Helvetica-Bold',
                               textColor=colors.HexColor('#E8A020'), alignment=TA_CENTER, spaceAfter=4, leading=18)
    story.append(vsp(12*mm))
    story.append(Paragraph(f'DEPARTMENT OF {dept_name.upper()}', dept_sty))
    story.append(Paragraph(college_name.upper(), coll_sty))
    story.append(vsp(12*mm))

    # ── Ampersand ────────────────────────────────────────────────────────────
    story.append(Paragraph('&', ParagraphStyle('amp', fontSize=18, fontName='Helvetica-Bold',
                                                textColor=DGRAY, alignment=TA_CENTER, spaceAfter=4)))
    story.append(vsp(4))

    # ── Second party: Xyzon logo ──────────────────────────────────────────────
    try:
        xyzon_img = Image(xyzon_logo_path)
        xyzon_img = scale_image(xyzon_img, 10*cm, 10*cm)
        xyzon_img.hAlign = 'CENTER'
        story.append(xyzon_img)
    except:
        story.append(Paragraph('', ParagraphStyle('xi', fontSize=14,
            fontName='Helvetica-Bold', textColor=NAVY, alignment=TA_CENTER)))

    story.append(Paragraph('XYZON INNOVATIONS PRIVATE LIMITED',
        ParagraphStyle('xn', fontSize=13, fontName='Helvetica-Bold',
                       textColor=colors.HexColor('#E8A020'), alignment=TA_CENTER, spaceAfter=4)))

    story.append(vsp(18*mm))
    story.append(Paragraph(f'Date: {date_disp}',
        ParagraphStyle('covdt', fontSize=10, fontName='Helvetica',
                       textColor=DGRAY, alignment=TA_CENTER)))

    story.append(PageBreak())


def build_parties(story, data, st):
    story.append(SectionBar('PARTIES TO THIS AGREEMENT'))
    story.append(vsp(4))

    college_name = data.get('collegeName','')
    dept_name    = data.get('departmentName','')
    college_addr = data.get('collegeAddress','')
    college_city = data.get('collegeCity','')
    college_st   = data.get('collegeState','')
    college_pin  = data.get('collegePincode','')
    full_addr    = ', '.join(filter(None,[college_addr,college_city,college_st,college_pin]))
    hod_name     = data.get('hodName','')
    hod_desig    = data.get('hodDesignation','')
    mou_date     = data.get('mouDate','')
    date_str     = date_to_words(mou_date) if mou_date else datetime.now().strftime('%d.%m.%Y')

    intro = (
        f"This Memorandum of Understanding (herein after called as the '<b>MOU</b>') is entered into on "
        f"this the {date_str},"
    )
    story.append(Paragraph(intro, st['body_j']))
    story.append(vsp(3))
    story.append(Paragraph('<b>BETWEEN</b>', st['body_bold']))
    story.append(vsp(2))

    p1 = (
        f"<b>{college_name}</b>, located at {full_addr}, the <b>First Party</b> represented herein by "
        f"<b>{hod_name}</b>, {hod_desig}, {college_name} (herein after referred as '<b>First Party</b>', "
        f"the Institution which expression, unless excluded by or repugnant to the subject or context shall "
        f"include its successors – in-office, administrators and assigns)."
    )
    story.append(Paragraph(p1, st['body_j']))
    story.append(vsp(3))
    story.append(Paragraph('<b>AND</b>', st['body_bold']))
    story.append(vsp(2))

    p2 = (
        "M/s. <b>Xyzon Innovations Private Limited</b>, located at Campus-1A, MGR Main Rd, "
        "Kodandarama Nagar, Perungudi, Chennai, Tamil Nadu 600096, the second party consistently works "
        "for transforming India from an IT support hub to the development hub of the world. "
        "(Here in after referred to as \"<b>Second Party</b>,\" which expression, unless excluded by or "
        "repugnant to the subject or context shall include its successors – in-office, administrators, "
        "and assigns)"
    )
    story.append(Paragraph(p2, st['body_j']))
    story.append(vsp(3))
    story.append(Paragraph(
        "(First Party and Second Party are herein after jointly referred to as '<b>Parties</b>' and individually as '<b>Party</b>')",
        st['body_j']))
    story.append(vsp(6))

# ── WHEREAS ───────────────────────────────────────────────────────────────────
def build_whereas(story, data, st):
    story.append(SectionBar('WHEREAS'))
    story.append(vsp(4))

    college_name = data.get('collegeName','College Name')

    items = [
        (f"A)", f"First Party is a Higher Education Institution named: <b>{college_name}</b>. "
         f"Second party, <b>Xyzon Innovations Private Limited</b> is driving the vision of Viksit Bharat "
         f"2047 by delivering global certifications, corporate trainings, software product development and "
         f"creative services. Transforming India from an IT support hub to the development hub of the world."),
        ("B)", "First Party and Second Party believe that collaboration and co-operation between themselves "
         "will promote more effective use of each of their resources, and provide each of them with enhanced opportunities."),
        ("C)", "The Parties intend to cooperate and focus their efforts on cooperation within area of Skill "
         "Based Training, Education and Research."),
        ("D)", "Both Parties, desire to sign this MoU for advancing their mutual interests."),
    ]
    for lbl, txt in items:
        row = Table([[Paragraph(f'<b>{lbl}</b>', st['body_bold']),
                      Paragraph(txt, st['clause_body'])]],
                    colWidths=[1*cm, 14.5*cm])
        row.setStyle(TableStyle([
            ('VALIGN',(0,0),(-1,-1),'TOP'),
            ('TOPPADDING',(0,0),(-1,-1),2),
            ('BOTTOMPADDING',(0,0),(-1,-1),2),
            ('LEFTPADDING',(0,0),(-1,-1),0),
            ('RIGHTPADDING',(0,0),(-1,-1),0),
        ]))
        story.append(row)

    story.append(vsp(6))
    story.append(Paragraph(
        "<b>NOW THEREFORE, IN CONSIDERATION OF THE MUTUAL PROMISES SET FORTH IN THIS MOU, "
        "THE PARTIES HERETO AGREE AS FOLLOWS:</b>", st['body_j']))
    story.append(vsp(6))

# ── CLAUSES ───────────────────────────────────────────────────────────────────
def build_clauses(story, data, st):
    college_name  = data.get('collegeName','the Institution')
    duration      = data.get('duration','3')
    purposes      = data.get('mouPurpose',[])
    college_city  = data.get('collegeCity','Chennai')

    # CLAUSE 1
    story.append(Paragraph('CLAUSE 1 — CO-OPERATION', st['clause_head']))
    clauses_1 = [
        ("1.", f"Both Parties are united by common interests and objectives, and they shall establish channels "
         f"of communication and co-operation that will promote and advance their respective operations within "
         f"<b>{college_name}</b> and its related wings. The Parties shall keep each other informed of potential "
         f"opportunities and shall share all information that may be relevant to secure additional opportunities."),
        ("2.", f"First Party and Second Party co-operation will facilitate effective utilization of the intellectual "
         f"capabilities of the faculty of First Party providing significant inputs to them in developing suitable "
         f"teaching / training systems, keeping in mind the needs of the industry, the Second Party and also will "
         f"collaborate and explore for consultancy opportunity."),
        ("3.", "The general terms of co-operation shall be governed by this MOU. The Parties shall cooperate with "
         "each other and shall, as promptly as is reasonably practical, enter into all relevant agreements, deeds "
         "and documents (the 'Definitive Documents') as may be required to give effect to the actions contemplated "
         "in terms of this MOU. Along with the Definitive Documents, this MOU shall represent the entire understanding "
         "as to the subject matter hereof and shall supersede any prior understanding between the Parties."),
    ]
    for num, text in clauses_1:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[0.8*cm, 14.7*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)

    # CLAUSE 2
    story.append(vsp(4))
    story.append(Paragraph('CLAUSE 2 — SCOPE OF THE MoU', st['clause_head']))

    scope_items = [
        ("1.", "The budding graduates from the institutions could play a key role in technological up-gradation, "
         "innovation and competitiveness of an industry. Both parties believe that close co-operation between "
         "the two would be of major benefit to the student community to enhance their skills and knowledge."),
        ("2.", f"<b>Industrial Training &amp; Visits:</b> Industry and Institution interaction will give an insight "
         f"into the latest developments / requirements of the industries; the Second Party to permit the Faculty "
         f"and Students of <b>{college_name}</b> to visit its office and also involve in Industrial Training "
         f"Programs. The Second Party will provide its Labs / Workshops / Industrial Sites for the hands-on "
         f"training of the learners enrolled with the First Party."),
        ("3.", f"<b>Internships and Placement of Students:</b> Second Party will actively engage to help the "
         f"delivery of the Internship and placement Assistance for students of <b>{college_name}</b> into "
         f"internships/jobs as per AICTE internship Policy. The Second Party will also register itself on "
         f"AICTE Internship Policy Portal for disseminating the Internship opportunities available with them."),
        ("4.", f"<b>Skill Development Programs:</b> Second Party to train the students of <b>{college_name}</b> "
         f"on the emerging technologies in order to bridge the skill gap and make them industry ready."),
        ("5.", "Both Parties to obtain all internal approvals, consents, permissions, and licenses of whatsoever "
         "nature required for offering the Programs on the terms specified herein."),
        ("6.", f"There is no financial commitment on the part of <b>{college_name}</b>, the First Party to take "
         f"up any program mentioned in the MoU. If there is any financial consideration, it will be dealt separately."),
    ]
    for num, text in scope_items:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[0.8*cm, 14.7*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)

    

    # CLAUSE 3
    story.append(Paragraph('CLAUSE 3 — INTELLECTUAL PROPERTY', st['clause_head']))
    story.append(Paragraph(
        "<b>3.1</b>  Nothing contained in this MOU shall, by express grant, implication, Estoppel or otherwise, "
        "create in either Party any right, title, interest, or license in or to the intellectual property "
        "(including but not limited to know-how, inventions, patents, copy rights and designs) of the other Party.",
        st['clause_body']))

    # CLAUSE 4
    story.append(vsp(4))
    story.append(Paragraph('CLAUSE 4 — VALIDITY', st['clause_head']))
    validity_items = [
        ("1.", f"This Agreement will be valid for a period of <b>{duration} year(s)</b> from the date of signing "
         f"or until it is expressly terminated by either Party on mutually agreed terms, during which period "
         f"Xyzon Innovations Private Limited, the Second Party, will take effective steps for implementation of this MOU."),
        ("2.", "Second Party after termination of this Agreement by way of communication, correspondence etc., "
         "shall not be construed as an extension of this MOU."),
        ("3.", "Both Parties may terminate this MOU upon 30 calendar days' notice in writing. In the event of "
         "Termination, both parties have to discharge their obligation."),
    ]
    for num, text in validity_items:
        row = Table([[Paragraph(f'<b>{num}</b>', st['body_bold']),
                      Paragraph(text, st['clause_body'])]],
                    colWidths=[0.8*cm, 14.7*cm])
        row.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),
                                  ('TOPPADDING',(0,0),(-1,-1),1),
                                  ('BOTTOMPADDING',(0,0),(-1,-1),3),
                                  ('LEFTPADDING',(0,0),(-1,-1),0),
                                  ('RIGHTPADDING',(0,0),(-1,-1),0)]))
        story.append(row)

    # CLAUSE 5
    story.append(vsp(4))
    story.append(Paragraph('CLAUSE 5 — RELATIONSHIP BETWEEN THE PARTIES', st['clause_head']))
    story.append(Paragraph(
        "<b>5.1</b>  It is expressly agreed that First Party and Second Party are acting under this MOU as "
        "independent contractors, and the relationship established under this MOU shall not be construed as a "
        "partnership. Neither Party is authorized to use the other Party's name in any way, to make any "
        "representations or create any obligation or liability, expressed or implied, on behalf of the other "
        "Party, without the prior written consent of the other Party.",
        st['clause_body']))
    story.append(Paragraph(
        f"Any divergence or difference derived from the interpretation or application of the MoU shall be "
        f"resolved by arbitration between the parties as per the Arbitration and Conciliation Act, 1996. "
        f"The place of the arbitration shall be at {college_city or 'the District Headquarters of the First Party'}. "
        f"This undertaking is to be construed in accordance with Indian Law with exclusive jurisdiction in "
        f"the Courts of Chennai.",
        st['clause_body']))
    story.append(vsp(6))
   
# ── SCHEDULES ─────────────────────────────────────────────────────────────────
def build_schedule(story, data, st):
    story.append(SectionBar('SCHEDULE — PARTY PARTICULARS'))
    story.append(vsp(6))

    story.append(Paragraph('PARTICULARS OF THE FIRST PARTY (Institution)', st['schedule_hd']))
    rows1 = [
        ('Institution Name', data.get('collegeName','')),
        ('Department', data.get('departmentName','')),
        ('Affiliated University', data.get('affiliatedUniversity','')),
        ('Registered Address', ', '.join(filter(None,[
            data.get('collegeAddress',''), data.get('collegeCity',''),
            data.get('collegeState',''), data.get('collegePincode','')]))),
        ('Phone', data.get('collegePhone','')),
        ('Email', data.get('collegeEmail','')),
        ('Website', data.get('collegeWebsite','')),
        ('NAAC Grade', data.get('naacGrade','')),
        ('Year of Establishment', data.get('yearOfEstablishment','')),
        ('Total Students', data.get('totalStudents','')),
        ('HOD / Coordinator', data.get('hodName','')),
        ('HOD Designation', data.get('hodDesignation','')),
        ('HOD Email', data.get('hodEmail','')),
        ('Principal / Director', data.get('principalName','')),
        ('Authorized Signatory', data.get('authorizedSignatory','')),
        ('Signatory Designation', data.get('signatoryDesignation','')),
    ]
    story.append(info_table(rows1, st))
    story.append(vsp(8))

    story.append(Paragraph('PARTICULARS OF THE SECOND PARTY', st['schedule_hd']))
    rows2 = [
        ('Company Name', 'Xyzon Innovations Private Limited'),
        ('Type of Company', 'Private Limited'),
        ('Registered Address', 'Campus-1A, MGR Main Rd, Kodandarama Nagar, Perungudi, Chennai, Tamil Nadu 600096'),
        ('GST Number', '33AAACX5763A1ZM'),
        ('PAN Number', 'AAACX5763A'),
        ('Email', 'xyzoninnovations@gmail.com'),
        ('Website', 'xyzon.in'),
    ]
    story.append(info_table(rows2, st))
    story.append(vsp(8))

    story.append(PageBreak())
    story.append(Paragraph('MOU TERMS', st['schedule_hd']))
    mou_date = data.get('mouDate','')
    rows3 = [
        ('Commencement Date', datetime.strptime(mou_date,'%Y-%m-%d').strftime('%d %B %Y') if mou_date else '—'),
        ('Duration', f"{data.get('duration','3')} Year(s)"),
        ('Areas of Collaboration', ', '.join(data.get('mouPurpose',[])) or '—'),
        ('Additional Clauses', data.get('additionalClauses','') or 'Nil'),
    ]
    story.append(info_table(rows3, st))
    

# ── SIGNATURE PAGE ────────────────────────────────────────────────────────────
def build_signatures(story, data, st):
    story.append(SectionBar('IN WITNESS WHEREOF'))
    story.append(vsp(6))
    story.append(Paragraph(
        "The authorized representatives of the parties hereto have set their respective hands on "
        "these presents on the date, month and year first hereinabove written.",
        st['body_j']))
    story.append(vsp(10))

    college_name = data.get('collegeName','College Name')
    auth_sig     = data.get('authorizedSignatory','')
    auth_desig   = data.get('signatoryDesignation','Authorized Signatory')
    sig_b64      = data.get('partySignature','')
    college_addr = ', '.join(filter(None,[data.get('collegeAddress',''),
                                          data.get('collegeCity',''),data.get('collegeState',''),
                                          data.get('collegePincode','')]))
    college_email= data.get('collegeEmail','')
    college_ph   = '+91 ' + data.get('collegePhone','')
    mou_date     = data.get('mouDate','')
    try:
        date_disp = datetime.strptime(mou_date,'%Y-%m-%d').strftime('%d %B %Y') if mou_date else datetime.now().strftime('%d %B %Y')
    except:
        date_disp = datetime.now().strftime('%d %B %Y')

    sn = ParagraphStyle('sn', fontSize=10, fontName='Helvetica-Bold', textColor=NAVY, alignment=TA_CENTER, spaceAfter=2)
    sc = ParagraphStyle('sc', fontSize=8.5, fontName='Helvetica', textColor=DGRAY, alignment=TA_CENTER, leading=12)
    so = ParagraphStyle('so', fontSize=7.5, fontName='Helvetica', textColor=colors.HexColor('#9CA3AF'), alignment=TA_CENTER, leading=11)

    # ── First Party Cell ──────────────────────────────────────────────────────
    fp_items = [Paragraph(f'<b>For {college_name}</b>', sn), Spacer(1,4)]
    # Institutional seal box
    fp_items.append(Table([[Paragraph(
        'INSTITUTIONAL SEAL / STAMP',
        ParagraphStyle('seal', fontSize=7, fontName='Helvetica', textColor=colors.HexColor('#c0ccdd'),
                        alignment=TA_CENTER, leading=10)
    )]], colWidths=[5.5*cm],
    style=TableStyle([
        ('BOX',(0,0),(0,0),0.6,colors.HexColor('#c8d6ea')),
        ('TOPPADDING',(0,0),(0,0),22),('BOTTOMPADDING',(0,0),(0,0),22),
        ('LEFTPADDING',(0,0),(0,0),8),('RIGHTPADDING',(0,0),(0,0),8),
        ('ALIGN',(0,0),(0,0),'CENTER'),
        ('VALIGN',(0,0),(0,0),'MIDDLE'),
    ])))
    # Digital signature if provided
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
        Paragraph(f'<b>{auth_sig}</b>' if auth_sig else '______________________________', sn),
        Paragraph(auth_desig, sc),
        Paragraph(college_name, sc),
        Spacer(1,4),
        Paragraph(f'<b>Date:</b> {date_disp}', sc),
        Spacer(1,6),
        Paragraph(college_addr, so),
        Paragraph(college_email, so),
        Paragraph(college_ph, so),
    ]

    # ── Second Party Cell (Xyzon) ─────────────────────────────────────────────
    sp_items = [Paragraph('<b>For Xyzon Innovations Private Limited</b>', sn), Spacer(1,4)]
    sp_items.append(Table([[Paragraph(
        'COMPANY SEAL / STAMP',
        ParagraphStyle('seal2', fontSize=7, fontName='Helvetica', textColor=colors.HexColor('#c0ccdd'),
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
    story.append(vsp(16))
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
        title='Memorandum of Understanding – Xyzon Innovations',
        author='Xyzon Innovations Private Limited'
    )

    pt = PageTemplate('ACADEMIC PARTNERSHIP – MOU')
    story = []
    st = make_styles()

    build_cover(story, data, st)
    build_parties(story, data, st)
    build_whereas(story, data, st)
    build_clauses(story, data, st)
    build_schedule(story, data, st)
    build_signatures(story, data, st)

    doc.build(story, onFirstPage=pt, onLaterPages=pt)
    print(f"Academic MOU generated: {out_path}")

if __name__ == '__main__':
    generate(sys.argv[1], sys.argv[2])
