import React, { createContext, useContext, useState, ReactNode } from 'react';
import apiClient from '../api';
import { Product } from '../api/product';

export interface DataType {
    data?: Product[];
    totalProducts?: string | number;
}

interface DataContextType {
    data: DataType;
    setData: React.Dispatch<React.SetStateAction<DataType>>;
    fetchData: (params: { page: string; limit: string; [key: string]: any }) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider = ({ children }: { children: ReactNode }) => {
    const [data, setData] = useState<DataType>({});

    const fetchData = async (newParams: { page: string; limit: string; [key: string]: any }) => {
        try {
            const response = await apiClient.get("/admin/products", { params: newParams });
            setData(response.data);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    return (
        <DataContext.Provider value={{ data, setData, fetchData }}>
            {children}
        </DataContext.Provider>
    );
};

export const useData = () => {
    const context = useContext(DataContext);
    if (!context) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};