"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { authClient } from "@/lib/auth/client";
import { Icon } from "./Icon";
export const NAV=[{href:"/dashboard",label:"Overview",icon:"overview"},{href:"/dashboard/assistant",label:"AI Assistant",icon:"assistant"},{href:"/dashboard/memories",label:"Memories",icon:"memories"},{href:"/dashboard/search",label:"Search",icon:"search"},{href:"/dashboard/vault",label:"Vault",icon:"vault"},{href:"/dashboard/tasks",label:"Tasks",icon:"tasks"},{href:"/dashboard/actions",label:"Action History",icon:"check"},{href:"/dashboard/knowledge",label:"Knowledge",icon:"knowledge"},{href:"/dashboard/devices",label:"Devices",icon:"settings"},{href:"/dashboard/plans",label:"Plans",icon:"knowledge"},{href:"/dashboard/settings",label:"Settings",icon:"settings"}];
export function Sidebar({onNavigate}:{onNavigate?:()=>void}){
 const pathname=usePathname(),router=useRouter();
 async function logout(){await authClient.signOut();router.replace("/login");router.refresh();}
 return <nav aria-label="Dashboard" className="flex h-full flex-col gap-1 p-4">
 <Link href="/" className="mb-6 flex items-center gap-2.5 px-2 font-display text-lg font-semibold"><Logo size={26}/> ORBIT</Link>
 {NAV.map(n=>{const active=n.href==="/dashboard"?pathname===n.href:pathname.startsWith(n.href);return <Link key={n.href} href={n.href} onClick={onNavigate} aria-current={active?"page":undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${active?"bg-gradient-to-r from-violet/25 to-volt/15 text-white shadow-[inset_2px_0_0_#8b5cf6]":"text-mist hover:bg-white/5 hover:text-white"}`}><Icon name={n.icon}/>{n.label}</Link>})}
 <button onClick={logout} className="mt-auto rounded-xl px-3 py-2.5 text-left text-sm text-mist hover:bg-white/5 hover:text-white">Log out</button>
 </nav>;
}
