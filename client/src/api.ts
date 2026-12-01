const API_BASE=import.meta.env.VITE_API_URL??"http://localhost:4100/api/v1";
export interface Session { accessToken:string; user:{id:string;name:string;email:string}; organization:{id:string;name:string;slug:string}; membership:{role:string} }
export interface Asset { _id:string;assetCode:string;name:string;type:string;status:string;jurisdiction:string;ownerName:string;applicationNumber?:string;registrationNumber?:string;expiryDate?:string;updatedAt:string }
async function request<T>(path:string,token?:string,init:RequestInit={}):Promise<T>{
 const response=await fetch(`${API_BASE}${path}`,{...init,headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{}),...init.headers}});
 const body= response.status===204?undefined:await response.json().catch(()=>undefined);
 if(!response.ok)throw new Error(body?.error?.message??`Request failed (${response.status})`);
 return body as T;
}
export const api={
 register:(data:Record<string,string>)=>request<Session>("/auth/register",undefined,{method:"POST",body:JSON.stringify(data)}),
 login:(data:Record<string,string>)=>request<Session>("/auth/login",undefined,{method:"POST",body:JSON.stringify(data)}),
 me:(token:string)=>request<{user:Session["user"];organization:Session["organization"];role:string}>("/auth/me",token),
 assets:(token:string,q="")=>request<{items:Asset[];total:number;page:number;totalPages:number}>(`/assets?limit=50${q?`&q=${encodeURIComponent(q)}`:""}`,token),
 createAsset:(token:string,data:Record<string,string>)=>request<{item:Asset}>("/assets",token,{method:"POST",body:JSON.stringify(data)})
};