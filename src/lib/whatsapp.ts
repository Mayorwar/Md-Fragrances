const naira=(amount:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",currencyDisplay:"narrowSymbol",maximumFractionDigits:0}).format(amount);
export interface WhatsAppMessageSettings { brandName:string; whatsappNumber:string; generalWhatsAppMessage?:string; productWhatsAppTemplate?:string }
export interface WhatsAppOrderItem {name:string;variantLabel?:string|null;quantity:number;totalPrice:number}
export interface WhatsAppOrderDetails {orderNumber:string;customerName:string;customerPhone:string;customerEmail?:string|null;address:string;city:string;state:string;subtotal:number;deliveryFee:number;totalAmount:number;items:WhatsAppOrderItem[];notes?:string;isPickup?:boolean}

/** Single wa.me constructor. The number path is digits only and the message is encoded once. */
export function buildWhatsAppUrl(phone:string|null|undefined,message:string):string {
 let digits=(phone||"").replace(/\D/g,"");
 if(digits.length===11&&digits.startsWith("0"))digits=`234${digits.slice(1)}`;
 else if(digits.length===10)digits=`234${digits}`;
 if(!digits)throw new Error("A WhatsApp phone number is required to create this link.");
 return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
export function renderWhatsAppTemplate(template:string,values:Record<string,string|number>):string {
 return template.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(match,key:string)=>Object.prototype.hasOwnProperty.call(values,key)?String(values[key]):match);
}
export function generateGeneralWhatsAppUrl(settings:WhatsAppMessageSettings):string {
 const text=settings.generalWhatsAppMessage||"Hello {brand}, I would like to place an order. Please help me.";
 return buildWhatsAppUrl(settings.whatsappNumber,renderWhatsAppTemplate(text,{brand:settings.brandName}));
}
export function generateProductWhatsAppUrl(settings:WhatsAppMessageSettings,item:{product:string;variant:string;quantity:number;price:number;link:string}):string {
 const text=settings.productWhatsAppTemplate||"Hello {brand}, I would like to order: {product}, {variant}, quantity {quantity}, price ₦{price}. Link: {link}";
 return buildWhatsAppUrl(settings.whatsappNumber,renderWhatsAppTemplate(text,{brand:settings.brandName,product:item.product,variant:item.variant,quantity:item.quantity,price:new Intl.NumberFormat("en-NG").format(item.price),link:item.link}));
}
export function generateCartWhatsAppUrl(settings:WhatsAppMessageSettings,items:{name:string;variantLabel?:string|null;quantity:number;price:number}[],subtotal:number):string {
 const lines=items.map((item,i)=>`${i+1}. ${item.name}${item.variantLabel?` (${item.variantLabel})`:""} — quantity ${item.quantity} — ${naira(item.price*item.quantity)}`).join("\n");
 return buildWhatsAppUrl(settings.whatsappNumber,`Hello ${settings.brandName}, I would like to order these items:\n${lines}\nSubtotal: ${naira(subtotal)}\nPlease confirm the delivery fee to my state.`);
}
export function generateWhatsAppOrderUrl(details:WhatsAppOrderDetails,phone?:string|null,brandName="MD Store"):string {
 const items=details.items.map((item,i)=>`${i+1}. ${item.name}${item.variantLabel?` (${item.variantLabel})`:""} — quantity ${item.quantity} — ${naira(item.totalPrice)}`).join("\n");
 const message=`Hello ${brandName}, I would like to confirm this order.\nOrder number: ${details.orderNumber}\nCustomer: ${details.customerName}\nPhone: ${details.customerPhone}${details.customerEmail?`\nEmail: ${details.customerEmail}`:""}\nItems:\n${items}\nSubtotal: ${naira(details.subtotal)}\nDelivery fee${details.isPickup?" (pickup)":` to ${details.state}`}: ${details.deliveryFee===0?"FREE":naira(details.deliveryFee)}\nTotal: ${naira(details.totalAmount)}\nAddress: ${details.address}, ${details.city}, ${details.state}${details.notes?`\nNotes: ${details.notes}`:""}`;
 return buildWhatsAppUrl(phone,message);
}
export function generateAdminCustomerChatUrl(phone:string,customerName:string,orderNumber:string,brandName="MD Store"):string {
 return buildWhatsAppUrl(phone,`Hello ${customerName}, this is ${brandName} about your order ${orderNumber}.`);
}
export function generatePaymentHelpWhatsAppUrl(phone:string,brandName:string,reference:string):string {
 return buildWhatsAppUrl(phone,`Hello ${brandName}, my payment reference ${reference} failed. Please help me.`);
}
