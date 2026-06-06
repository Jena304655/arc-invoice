"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";
const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS||"0x0") as `0x${string}`;
const ABI = [
  {name:"create",type:"function",stateMutability:"nonpayable",inputs:[{name:"payer",type:"address"},{name:"description",type:"string"},{name:"amount",type:"uint256"}],outputs:[]},
  {name:"pay",type:"function",stateMutability:"payable",inputs:[{name:"id",type:"uint256"}],outputs:[]},
  {name:"cancel",type:"function",stateMutability:"nonpayable",inputs:[{name:"id",type:"uint256"}],outputs:[]},
  {name:"getInvoice",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"tuple",components:[{name:"creator",type:"address"},{name:"payer",type:"address"},{name:"description",type:"string"},{name:"amount",type:"uint256"},{name:"status",type:"uint8"},{name:"createdAt",type:"uint256"},{name:"paidAt",type:"uint256"}]}]},
  {name:"getMyInvoices",type:"function",stateMutability:"view",inputs:[{name:"user",type:"address"}],outputs:[{type:"uint256[]"}]},
  {name:"totalInvoices",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
] as const;
const STATUS_LABEL = ["Pending","Paid","Cancelled"];
const STATUS_COLOR = ["text-yellow-400","text-green-400","text-gray-500"];
const fmt = (a:string)=>`${a.slice(0,6)}...${a.slice(-4)}`;
export default function App() {
  const {address,isConnected} = useAccount();
  const [tab,setTab] = useState<"view"|"create">("view");
  const [viewId,setViewId] = useState("0");
  const [form,setForm] = useState({payer:"",desc:"",amount:"10"});
  const {data:total,refetch:rTotal} = useReadContract({address:ADDR,abi:ABI,functionName:"totalInvoices"});
  const {data:inv,refetch:rInv} = useReadContract({address:ADDR,abi:ABI,functionName:"getInvoice",args:[BigInt(viewId||"0")]});
  const {data:myIds} = useReadContract({address:ADDR,abi:ABI,functionName:"getMyInvoices",args:address?[address]:undefined,query:{enabled:!!address}});
  const {writeContract,data:txHash,isPending,reset} = useWriteContract();
  const {isSuccess,isLoading:isConfirming} = useWaitForTransactionReceipt({hash:txHash,query:{enabled:!!txHash}});
  useEffect(()=>{if(!isSuccess)return;rTotal();rInv();setForm({payer:"",desc:"",amount:"10"});reset();setTab("view");},[isSuccess]);// eslint-disable-line
  const busy = isPending||isConfirming;
  const isCreator = address?.toLowerCase()===inv?.creator.toLowerCase();
  const isPayer = !inv?.payer||inv.payer==="0x0000000000000000000000000000000000000000"||address?.toLowerCase()===inv?.payer.toLowerCase();
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🧾</span><span className="font-bold text-lg">Arc Invoice</span><span className="text-xs bg-sky-500/20 text-sky-400 border border-sky-500/30 px-2 py-0.5 rounded-full">{total?.toString()??"0"} invoices</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-sky-400 to-blue-500 bg-clip-text text-transparent">Invoices 🧾</h1><p className="text-gray-400 text-sm mt-1">Create & pay USDC invoices on Arc</p></div>
        {busy&&<div className="text-center text-sm text-sky-400 bg-sky-500/10 border border-sky-500/20 rounded-xl py-3 animate-pulse">{isPending?"Confirm in wallet...":"Processing..."}</div>}
        <div className="flex gap-2">
          {(["view","create"] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-sky-500 text-white":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"New Invoice":"View Invoice"}</button>)}
        </div>
        {tab==="create"&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          {[["payer","Payer Address (optional)","0x..."],["desc","Description","Web design services..."],["amount","Amount (USDC)","10"]].map(([k,l,p])=>(
            <div key={k} className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">{l}</label>
            <input value={(form as any)[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} placeholder={p} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500"/></div>
          ))}
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[(form.payer||"0x0000000000000000000000000000000000000000") as `0x${string}`,form.desc,parseEther(form.amount||"0")]})} disabled={!isConnected||busy||!form.desc||!form.amount} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-sky-500 to-blue-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"Creating...":"Create Invoice 🧾"}</button>
        </div>}
        {tab==="view"&&<div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Invoice ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500"/>
          {myIds&&myIds.length>0&&<div className="text-xs text-gray-500">Your invoice IDs: {myIds.map(n=>n.toString()).join(", ")}</div>}
          {inv&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div><p className="text-xs text-gray-500">From: <span className="font-mono text-gray-300">{fmt(inv.creator)}</span></p>{inv.payer!=="0x0000000000000000000000000000000000000000"&&<p className="text-xs text-gray-500">To: <span className="font-mono text-gray-300">{fmt(inv.payer)}</span></p>}</div>
              <span className={`text-xs px-2 py-1 rounded-full font-semibold bg-gray-800 border border-gray-700 ${STATUS_COLOR[inv.status]}`}>{STATUS_LABEL[inv.status]}</span>
            </div>
            <p className="text-sm text-gray-300">{inv.description}</p>
            <div className="flex justify-between text-sm"><span className="text-gray-400">Amount</span><span className="font-bold text-sky-400">{formatEther(inv.amount)} USDC</span></div>
            {inv.status===0&&isPayer&&<button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"pay",args:[BigInt(viewId)],value:inv.amount})} disabled={!isConnected||busy} className="w-full py-3 bg-sky-500 text-white font-bold rounded-xl hover:bg-sky-400 disabled:opacity-40">{busy?"...":"Pay Invoice"}</button>}
            {inv.status===0&&isCreator&&<button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"cancel",args:[BigInt(viewId)]})} disabled={busy} className="w-full py-2 bg-gray-700 text-gray-300 font-semibold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">{busy?"...":"Cancel"}</button>}
          </div>}
        </div>}
        {!isConnected&&<div className="text-center py-8 border border-dashed border-gray-800 rounded-2xl text-gray-600">Connect wallet to create or pay invoices</div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
