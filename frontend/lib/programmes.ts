export const programmes = [
{slug:"information-technology",title:"Information Technology",school:"Computing & Technology",level:"Certificate",summary:"Explore computing fundamentals, information systems and practical digital skills."},
{slug:"software-development",title:"Software Development",school:"Computing & Technology",level:"Diploma",summary:"Explore programming, software design, databases and application development."},
{slug:"cybersecurity",title:"Cybersecurity",school:"Computing & Technology",level:"Professional short course",summary:"Explore secure computing, risk management and defensive security fundamentals."},
{slug:"accounting",title:"Accounting",school:"Business & Finance",level:"Diploma",summary:"Explore financial reporting, bookkeeping and management accounting."},
{slug:"business-management",title:"Business Management",school:"Business & Finance",level:"Diploma",summary:"Explore organisational management, entrepreneurship and business operations."},
{slug:"procurement-logistics",title:"Procurement & Logistics",school:"Supply Chain Management",level:"Diploma",summary:"Explore purchasing, inventory management and logistics operations."},
{slug:"warehouse-management",title:"Warehouse Management",school:"Supply Chain Management",level:"Certificate",summary:"Explore stock control, warehouse processes and inventory accuracy."},
{slug:"legal-studies",title:"Legal Studies",school:"Law & Governance",level:"Future development",summary:"Explore legal institutions, governance and business law."}
] as const;
export const schools=Array.from(new Set(programmes.map(p=>p.school)));
export const levels=Array.from(new Set(programmes.map(p=>p.level)));
