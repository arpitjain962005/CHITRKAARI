export interface OrderRow {
  id: string;
  created_at: string;
  event_id: string | null;
  token: string | null;
  token_seq: number | null;
  order_date: string;
  customer_name: string;
  product_id: string;
  product_name: string;
  base_color: string;
  size: string;
  quantity: number;
  total_amount: number;
  advance_amount: number;
  balance_amount: number;
  custom_text: string | null;
  raw_image_url: string | null;
  design_image_url: string | null;
  ai_style: string | null;
  design_category: string;
  status: 'pending_payment' | 'paid_advance' | 'done' | 'collected' | 'cancelled';
  stage: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  source: 'web' | 'walkin';
  collected_at: string | null;
}

export interface CounterOrder extends OrderRow {
  phone: string;
  instagram: string | null;
  founders_club: boolean;
}
