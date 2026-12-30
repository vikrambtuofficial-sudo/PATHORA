from pypdf import PdfWriter
O='/home/user/PATHORA/store/print/'
for n in('booklet','pamphlet-1-students','pamphlet-2-jobs','pamphlet-3-life'):
    w=PdfWriter();w.append(n+'.pdf');w.append('en-'+n+'.pdf');w.compress_identical_objects();w.add_metadata({'/Title':'ConsultBaat '+n});w.write(O+'consultbaat-'+n+'.pdf')
