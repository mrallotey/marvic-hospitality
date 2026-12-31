const items=[
 {label:"Overview",href:"/admin",key:"overview"},
 {label:"Reservations",href:"/admin/reservations",key:"reservations"},
 {label:"Rooms & rates",href:"/admin/rooms",key:"rooms"},
 {label:"Housekeeping",href:"/admin/housekeeping",key:"housekeeping"},
 {label:"Guests",href:"/admin/guests",key:"guests"},
 {label:"Payments",href:"/admin/payments",key:"payments"},
 {label:"Bar point of sale",href:"/admin/bar",key:"bar"},
 {label:"Online bar orders",href:"/admin/bar/orders",key:"bar-orders"},
 {label:"Expenses",href:"/admin/expenses",key:"expenses"},
 {label:"Staff & access",href:"/admin/staff",key:"staff"},
 {label:"Reports",href:"/admin/reports",key:"reports"},
 {label:"Data & recovery",href:"/admin/data",key:"data"}
];
export function AdminSidebar({active}:{active:string}){
 return <aside className="admin-sidebar"><a className="brand admin-brand" href="/"><span className="brand-mark">M</span><span><strong>MARVIC</strong><small>HOSPITALITY</small></span></a><p className="side-label">PROPERTY WORKSPACE</p>{items.map(item=><a key={item.key} className={"side-link "+(active===item.key?"active":"")} href={item.href}>{item.label}</a>)}<div className="sidebar-bottom"><span className="status-dot"></span><span>Marvic workspace</span><a href="/">View guest website ↗</a></div></aside>;
}
