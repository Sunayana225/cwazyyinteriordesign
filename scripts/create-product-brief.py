"""Author the requested product brief using the bundled document runtime."""
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

root=Path(__file__).resolve().parents[1]
doc=Document();section=doc.sections[0]
section.page_width=Inches(8.5);section.page_height=Inches(11)
section.top_margin=Inches(.72);section.bottom_margin=Inches(.7)
section.left_margin=section.right_margin=Inches(.8)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2']:
 style=doc.styles[name];style.font.name='Calibri';style.font.color.rgb=RGBColor(0,0,0)
normal=doc.styles['Normal'];normal.font.size=Pt(11);normal.paragraph_format.space_after=Pt(7)
normal.paragraph_format.line_spacing=1.08
doc.styles['Title'].font.size=Pt(30)
for border in list(doc.styles['Title'].element.iter(qn('w:pBdr'))):
 border.getparent().remove(border)
doc.styles['Heading 1'].font.size=Pt(20)
doc.styles['Heading 2'].font.size=Pt(12)
doc.styles['Heading 2'].paragraph_format.space_before=Pt(10)
section.header.paragraphs[0].text='ALVÉO   /   CLOSET DESIGN STUDIO'
section.header.paragraphs[0].runs[0].font.size=Pt(9)
footer=section.footer.paragraphs[0];footer.text='Product brief   •   24 October 2026                                      '
field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
def p(text):doc.add_paragraph(text)
def h(title,text):doc.add_heading(title,2);p(text)
def page(title):doc.add_page_break();doc.add_heading(title,1)
doc.add_paragraph('Alvéo closet design software',style='Title')
doc.add_paragraph('Problem and implemented features',style='Subtitle')
p('Alvéo helps homeowners, interior designers and closet makers turn room measurements and belongings into a coordinated storage design. Enter the space, clothing and shoes; generate and compare layouts; inspect fit and access; then prepare drawings and a review package.')
h('The problem it solves','A closet can look attractive while failing to hold the owner’s clothes, clear a window or open a drawer. Measurements, inventory, cabinet layout, hardware and costs are often considered separately. Alvéo brings these decisions into one editable model and shows shortages, conflicts and missing information before fabrication.')
h('How the design adapts','Changing dimensions, belongings, priorities or construction settings regenerates the design and its capacity assessment. Users can protect important collections, keep manual cabinet choices, compare complete design options and inspect proposed changes before applying them. Region can provide context; supplier selection is not required to generate a design.')
h('A typical project','Choose a room family, enter dimensions and inventory, add room features, generate options, adjust cabinets and drawer interiors, and review drawings and capacity. Add actual materials, hardware and rates when available to improve fabrication and quote detail. Save revisions locally and export a package for coordination.')
h('Presentation in this release','The studio includes elevation, floor plan and proportionate orthographic 3D views. The latest increment adds warm studio styling, directional material shading, cabinet contact shadows and frame paced drag rotation. These are dimension based SVG drawings; photorealistic rendering and articulated hardware simulation remain future work.')
page('Space and storage features')
h('Room families and measured geometry','Reach in, wardrobe wall, single wall walk in, L shape, U shape, corridor and island layouts. Cabinet and room dimensions, switchable input units, per wall depths, cabinet height below the ceiling, baseboards, floor offsets and sloped ceiling profiles. Polygon boundaries and positioned fitted wall segments support angled, interior and disconnected runs.')
h('Openings and access','Primary and additional doors with hinge and swing information; windows with reserved columns or fitted storage above and below; fixed and movable obstacles. Clearance checks cover cabinet intersections, room boundaries, drawer service space, door envelopes and personal reach. Positioned wall layouts can assess a conservative circulation route from an entered opening.')
h('Belongings and capacity','Clothing categories include hanging garments, folded clothing, bags, belts, ties and jewelry; footwear has category based counts. Adjustable item assumptions cover hanger spacing, garment drop, shoes, bags and folded ties. Measured shelf, drawer and hanging collections support quantities, item envelopes, orientation, layers, priority, must fit protection and optional item weights.')
h('Households and changing needs','Household and seasonal profiles, reserve percentages, demand comparisons and explicit application to active inventory. Inventory imports, bulk changes and history help update an existing design as belongings change.')
h('Automatic decisions and alternatives','Deterministic candidate searches allocate storage by shortage and priority. Background refinement runs in a cancellable worker. Complete space options compare room families; depth and width remedies show before and after evidence. Manual recipes and wall priorities remain meaningful. Checked conflicts and protected collection regressions can reject proposals.')
h('Cabinet and drawer editing','Add, remove, resize, reorder and change wall columns. Drag edits support cancellation and undo. Measured drawer organizers include category presets, compartments, named or locked dividers, item fit, liners, divider materials, notes and material estimates. Drawer selection works from drawings and exact location controls.')
page('Construction and presentation features')
h('Hardware compatibility','Import runner products and required components; select a SKU or allow compatible automatic selection. Checks include drawer length, cabinet depth, width deductions, side thickness, opening width, height, extension, stock and entered gross load. Actual drawer boxes affect usable space, organizers, drawings and parts. Unknown load ratings remain explicit.')
h('Tolerance and material inputs','Site, cut, material, installation, movement and item allowances affect supported fit checks and fabrication calculations. Boundary stand offs, conservative item envelopes and runner interval checks expose uncertain fits. Shelf checks use entered spans, planned loads and ratings. Standard reference item capacities have partial tolerance coverage.')
h('Parts and sheet planning','Carcass, back and drawer material thicknesses drive a simplified butt joint part list. Applied backs and bottoms, support bay parts, stock sheets, kerf, trim, grain direction and purchasing reserve feed deterministic sheet nesting. Unplaced parts and missing rates stay visible. Cut lists, nesting previews and construction worksheets can be exported.')
h('Supplier catalogs and quotes','Preview and apply imported board catalogs and hardware catalogs with supplier, revision, source, date, currency, prices and stock. Mixed board sheet sizes are supported; shared SKU demand is aggregated. Public HTTPS catalog feeds use bounded downloads and explicit apply. Quote reports identify stale catalogs, shortages, unpriced items and incomplete totals. Budget checks use entered costs and currency.')
h('Drawings and visual controls','Interactive elevations, floor plans and orthographic 3D show generated geometry. Drawing tools include dimensions, labels, high contrast, pan, zoom, ruler and preferences. 3D adds camera presets, rotation, wall visibility, island isolation, drawer selection and SVG export. Material, hardware and cabinet style preferences change the visual treatment.')
h('Coordination packages','Print selected walls, floor plans, organizers, measurements, household and reserve comparisons, construction, hardware and tolerance reports. Drawing records carry project information and wall references. Preflight checks retain concerns from omitted walls. Browser printing supports Save as PDF; other downloads include SVG, JSON and inventory, organizer and cut list data.')
page('Project control and product scope')
h('Saved projects and recovery','Browser local drafts, named designs, revisions, duplicates, comparisons and restores. Saved room templates, import previews, local library tools, storage locks, diagnostics, recovery and JSON backups support ongoing work. Downloaded backups can transfer projects between devices.')
h('Optional conversational assistant','An optional server configured AI assistant uses grounded design facts to propose supported inventory and planning changes. The local engine checks proposals before preview, apply and guarded undo. Access token protection, request bounds, rate limits, timeouts and revision guards support the integration. Core design generation requires no AI service or account.')
h('Review records','Record reviewer, date, notes and a coordination outcome against the actual design snapshot. Later changes make the record stale. Accepting a coordination review does not clear physical conflicts, missing survey information, unverified hardware or incomplete costs.')
h('Privacy and operation','Core planning runs without a database or required cloud account. Designs are stored in the current browser on the current device. Optional catalog requests depend on the source permitting browser access. Optional AI requires server credentials and explicit use. Authentication, cloud synchronization and shared real time collaboration are not implemented.')
h('What still requires care','Measured site verification and manufacturer instructions remain necessary. The system does not certify structural anchoring, legal compliance or accessibility. Hardware drilling and machining details, fully general joinery, live vendor purchasing and photorealistic rendering are not complete. Automated checks cover their stated models; they do not prove every physical installation safe or optimal.')
h('The next improvement program','The accompanying backlog contains exactly 1,000 identified delivery work items across 200 capabilities. Luxury presentation and smoother 3D interaction are the first implementation wave. Geometry, decision quality, hardware, tolerances and independent validation follow. Planned entries are not represented as shipped features.')
p('Feature inventory basis: repository README, intelligence roadmap, dynamic space implementation notes, manufacturing intelligence notes and the current spatial renderer and preview components. This brief describes the local software as inspected on 24 October 2026.')
out=root/'docs'/'itsme and my doc ya know.docx'
doc.save(out);print(out)
