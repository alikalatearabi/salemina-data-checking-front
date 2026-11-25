import apiClient from './index';

export type ProductStatus = 'APPROVED' | 'NOT_APPROVED' | 'SUSPENDED';

export interface Product {
  _id: string;
  id?: number;
  status?: ProductStatus;             
  has_pending_edit?: boolean;
  edit?: Partial<Product> | null;         
  main_data_status: number;
  extra_data_status: number;
  cluster: string;
  child_cluster: string;
  product_name: string;
  brand: string;
  picture_old: string;
  picture_new: string;
  picture_main_info: string;
  picture_extra_info: string;
  product_description: string;
  barcode?: string;
  state_of_matter: string;
  per: string;
  calorie: string;
  sugar: string;
  fat: string;
  salt: string;
  trans_fatty_acids: string;
  per_ext: string;
  calorie_ext: string;
  cal_fat: string;
  total_fat: string;
  saturated_fat: string;
  unsaturated_fat: string;
  trans_fat: string;
  protein: string;
  sugar_ext: string;
  carbohydrate: string;
  fiber: string;
  salt_ext: string;
  sodium: string;
  cholesterol: string;
  [key: string]: any;
  createdAt: Date;
  updatedAt: Date;
}

export const fetchProducts = async (page: number, limit: number): Promise<Product[]> => {
  try {
    const response = await apiClient.get(`/admin/products`, {
      params: { page, limit },
    });
    return response.data;
  } catch (error) {
    console.error('Failed to fetch products', error);
    throw error;
  }
};

export const updateProduct = async (productId: string, updatedProduct: Product) => {
  try {
    const cleanId = String(productId).trim();
    const response = await apiClient.put(`/admin/products/${cleanId}`, updatedProduct);
    return response.data;
  } catch (error) {
    console.error('Error updating product:', error);
    throw error;
  }
};

export const approveProduct = async (productId: string, payload: Partial<Product> = {}) => {
  const cleanId = String(productId).trim();
  const response = await apiClient.post(`/admin/products/${cleanId}/approve`, payload);
  return response.data;
};

export const rejectProductEdit = async (productId: string) => {
  const cleanId = String(productId).trim();
  const response = await apiClient.post(`/admin/products/${cleanId}/reject-edit`);
  return response.data;
};