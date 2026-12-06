import React, { useEffect, useState } from "react";
import moment from "moment-jalaali";
import { Modal, Input, Button, Select, Typography, InputNumber } from "antd";
import axios from "axios";
import { Product, getPrimaryProductImage } from "../../api/product";
import ProductImage from "./ProductImage";
import styles from "./EditProductModal.module.scss";
import { CloseOutlined, CheckCircleFilled } from "@ant-design/icons";

const { Title } = Typography;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface EditProductModalProps {
  visible: boolean;
  product: Product | null;
  onCancel: () => void;
  onSave: () => void;
  onChange: (key: string, value: any) => void;
}

const NUMERIC_FIELDS = [
  "calorie",
  "sugar",
  "fat",
  "salt",
  "per",
  "trans_fatty_acids",
  "state_of_matter",
];

interface EditProductModalProps {
  visible: boolean;
  product: Product | null;
  onCancel: () => void;
  onSave: () => void;
  onChange: (key: string, value: any) => void;
}


const ALL_PRODUCT_FIELDS = [
  { key: "barcode", label: "Barcode" },
  { key: "product_name", label: "Product Name" },
  { key: "brand", label: "Brand" },
  { key: "importer", label: "Importer" },
  { key: "product_description", label: "Product Description" },
  { key: "state_of_matter", label: "State Of Matter" },
  { key: "per", label: "Per" },
  { key: "calorie", label: "Calorie" },
  { key: "sugar", label: "Sugar" },
  { key: "fat", label: "Fat" },
  { key: "salt", label: "Salt" },
  { key: "trans_fatty_acids", label: "Trans Fatty Acids" },
  { key: "total_fat", label: "Total Fat" },
  { key: "saturated_fat", label: "Saturated Fat" },
  { key: "protein", label: "Protein" },
  { key: "carbohydrate", label: "Carbohydrate" },
  { key: "sugar_ext", label: "Sugar Ext" },
  { key: "fiber", label: "Fiber" },
  { key: "sodium", label: "Sodium" },
  { key: "cholesterol", label: "Cholesterol" },
];

// const excludedFields = [
//   "_id",
//   "main_data_status",
//   "extra_data_status",
//   "picture_old",
//   "picture_new",
//   "picture_main_info",
//   "picture_extra_info",
//   "createdAt",
//   "updatedAt",
//   "__v",
// ];

const imageFields = [
  { key: "picture_old", label: "Old Picture" },
  { key: "picture_new", label: "New Picture" },
  { key: "picture_main_info", label: "Main Info Picture" },
  { key: "picture_extra_info", label: "Extra Info Picture" },
];

const EditProductModal: React.FC<EditProductModalProps> = ({
  visible,
  product,
  onCancel,
  onSave,
  onChange,
}) => {
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [clusters, setClusters] = useState<string[]>([]);
  const [childClusters, setChildClusters] = useState<string[]>([]);
  const [selectedCluster, setSelectedCluster] = useState<string | null>(null);
  const [selectedChildCluster, setSelectedChildCluster] = useState<string | null>(null);
  //const [newCluster, setNewCluster] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 576);
  const [isTablet, setIsTablet] = useState(window.innerWidth <= 992 && window.innerWidth > 576);

  useEffect(() => {
    if (visible && product) {
      setSelectedCluster(product.cluster?.trim() ? product.cluster : null);
      setSelectedChildCluster(
        product.child_cluster?.trim() ? product.child_cluster : null,
      );

      axios
        .get(`${API_BASE_URL}/distinct-clusters`)
        .then((response) => {
          if (response.data && Array.isArray(response.data.clusters)) {
            const filteredClusters = response.data.clusters.filter(
              (cluster: string) => cluster.trim() !== "",
            );
            setClusters(filteredClusters);
          }
        })
        .catch((error) => {
          console.error("Error fetching clusters:", error);
        });
    } else if (!visible) {
      setSelectedCluster(null);
      setSelectedChildCluster(null);
    }
}, [visible, product]);

  useEffect(() => {
    if (selectedCluster) {
      axios
        .get(`${API_BASE_URL}/distinct-child-clusters`, {
          params: { cluster: selectedCluster },
        })
        .then((response) => {
          if (response.data && Array.isArray(response.data.childClusters)) {
            const fetched = response.data.childClusters.filter(
              (child: string) => child.trim() !== "",
            );
            const current = product?.child_cluster?.trim();
            const merged =
              current && !fetched.includes(current)
                ? [...fetched, current]
                : fetched;
            setChildClusters(merged);
            if (visible && current) {
              setSelectedChildCluster(current);
            }
          }
        })
        .catch((error) => {
          console.error("Error fetching child clusters:", error);
        });
    } else {
      setChildClusters([]);
      setSelectedChildCluster(null);
    }
  }, [selectedCluster, visible, product?.child_cluster]);

  const handleClusterChange = (value: string | string[]) => {
    const newValue = Array.isArray(value) ? value[0] : value;
    if (newValue) {
      if (!clusters.includes(newValue)) {
        setClusters([...clusters, newValue]);
      }
      setSelectedCluster(newValue);
      setSelectedChildCluster(null);
      onChange("cluster", newValue);
      onChange("child_cluster", "");
    } else {
      setSelectedCluster(null);
      setSelectedChildCluster(null);
      onChange("cluster", "");
    }
  };

  const handleChildClusterChange = (value: string | string[]) => {
    const newValue = Array.isArray(value) ? value[0] : value;
    if (newValue) {
      if (!childClusters.includes(newValue)) {
        setChildClusters([...childClusters, newValue]);
      }
      setSelectedChildCluster(newValue);
      onChange("child_cluster", newValue);
    } else {
      setSelectedChildCluster(null);
      onChange("child_cluster", "");
    }
  };

  // const handleAddCluster = () => {
  //   if (newCluster.trim() && !clusters.includes(newCluster)) {
  //     setClusters([...clusters, newCluster]);
  //     setSelectedCluster(newCluster);
  //     onChange("cluster", newCluster);
  //   }
  //   setNewCluster("");
  // };

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setImageModalVisible(true);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
    setImageModalVisible(false);
  };

  // Add window resize event listener
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 576);
      setIsTablet(window.innerWidth <= 992 && window.innerWidth > 576);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      <Modal
        width={isMobile ? "95%" : isTablet ? "90%" : "90%"}
        title={<Title level={isMobile ? 5 : 4}>Edit Product Details</Title>}
        open={visible}
        onCancel={onCancel}
        footer={[
          <div key="note" style={{ 
            textAlign: 'left', 
            marginRight: 'auto', 
            color: '#52c41a', 
            display: 'flex', 
            alignItems: 'center',
            fontSize: isMobile ? '12px' : '14px',
            flexGrow: 1
          }}>
            <CheckCircleFilled style={{ marginRight: 8 }} /> Saving will mark this product as checked
          </div>,
          <Button key="cancel" onClick={onCancel} className={styles.cancelButton}>
            Cancel
          </Button>,
          <Button key="save" type="primary" onClick={onSave} className={styles.saveButton}>
            Save Changes
          </Button>
        ]}
        destroyOnClose
        centered
        bodyStyle={{ padding: isMobile ? '12px' : '20px' }}
        style={{ top: isMobile ? 10 : 20 }}
      >
        {product && (
          <div className={styles.editProductContainer}>
            <div className={styles.imagesColumn}>
              {imageFields.map(({ key, label }) => {
                const imageUrl =
                  key === "picture_old"
                    ? getPrimaryProductImage(product)
                    : ((product[key as keyof Product] as string)?.trim() || "");

                return (
                  <div key={key} className={styles.imageField}>
                    <h4>{label}</h4>
                    {imageUrl ? (
                      <ProductImage
                        src={imageUrl}
                        alt={label}
                        className={styles.image}
                        onClick={() => handleImageClick(imageUrl)}
                      />
                    ) : (
                      <div className={styles.noImage}>No Image Available</div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className={styles.formColumn}>
              <div className={styles.fieldsContainer}>
                {/* ۱. اطلاعات پایه */}
                <div className={styles.sectionDivider}>Basic Information</div>
                {renderField("cluster", "Cluster")}
                {renderField("child_cluster", "Child Cluster")}
                {renderField("barcode", "Barcode")}

                {/* ۲. جزئیات محصول و ارزش غذایی (حتی اگر نال باشند نمایش داده می‌شوند) */}
                <div className={styles.sectionDivider}>Additional Details</div>
                {ALL_PRODUCT_FIELDS.filter(f => f.key !== "barcode").map((field) =>
                  renderField(field.key, field.label)
                )}

                {/* ۳. اطلاعات سیستمی */}
                <div className={styles.sectionDivider}>System Information</div>
                {product.createdAt && (
                  <div className={styles.field}>
                    <label>Creation Date</label>
                    <Input
                      value={moment(product.createdAt).format("jYYYY/jMM/jDD HH:mm")}
                      readOnly
                      className={styles.dateField}
                    />
                  </div>
                )}
                {product.updatedAt && (
                  <div className={styles.field}>
                    <label>Last Updated</label>
                    <Input
                      value={moment(product.updatedAt).format("jYYYY/jMM/jDD HH:mm")}
                      readOnly
                      className={styles.dateField}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={imageModalVisible}
        onCancel={closeImageModal}
        footer={null}
        width={isMobile ? "95vw" : isTablet ? "80vw" : "70vw"}
        centered
        destroyOnClose
        bodyStyle={{ padding: 0, backgroundColor: 'transparent' }}
        style={{ top: isMobile ? 10 : 20 }}
        maskStyle={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
        closeIcon={
          <Button 
            type="text" 
            icon={<CloseOutlined />} 
            style={{ 
              color: 'white', 
              fontSize: isMobile ? '16px' : '18px', 
              position: 'absolute', 
              top: 10, 
              right: 10, 
              zIndex: 1000,
              background: 'rgba(0, 0, 0, 0.2)',
              borderRadius: '50%',
              width: isMobile ? '32px' : '36px',
              height: isMobile ? '32px' : '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }} 
          />
        }
      >
        {selectedImage && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            padding: '20px',
            height: '80vh',
            width: '100%'
          }}>
            <ProductImage
              src={selectedImage}
              alt="Enlarged"
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                borderRadius: "8px",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.1)"
              }}
            />
          </div>
        )}
      </Modal>
    </>
  );
  
  function renderField(key: string, labelText?: string) {
    const isNumeric = NUMERIC_FIELDS.includes(key);
    const rawValue = (product as any)?.[key];
  return (
    <div key={key} className={styles.field}>
      <label>{labelText || key.replace(/_/g, " ")}</label>
      {key === "cluster" ? (
        <Select
            value={selectedCluster}
            onChange={handleClusterChange}
            allowClear
            showSearch
            style={{ width: "100%", direction: "rtl" }}
            dropdownStyle={{ direction: "rtl" }}
            placeholder="یک دسته‌بندی انتخاب کنید"
            options={clusters.map((c) => ({ value: c, label: c }))}
        />
    ) : key === "child_cluster" ? (
        <Select
            value={selectedChildCluster}
            onChange={handleChildClusterChange}
            allowClear
            showSearch
            style={{ width: "100%", direction: "rtl" }}
            dropdownStyle={{ direction: "rtl" }}
            placeholder="یک زیر دسته‌بندی انتخاب کنید"
            disabled={!selectedCluster}
            options={childClusters.map((c) => ({ value: c, label: c }))}
        />
    ) : isNumeric ? (
        <InputNumber
          style={{ width: "100%", direction: "ltr" }}
          value={rawValue !== null && rawValue !== undefined && rawValue !== "" ? Number(rawValue) : null}
          placeholder={`مقدار عددی ${labelText || key}`}
          onChange={(value) => onChange(key, value !== null && value !== undefined ? Number(value) : "")}
        />
      ) : (
        <Input
          value={(product as any)?.[key] !== undefined && (product as any)?.[key] !== null ? String((product as any)?.[key]) : ""}
          placeholder={`وارد کردن ${labelText || key}`}
          onChange={(e) => onChange(key, e.target.value)}
        />
      )}
    </div>
  );
}
};

export default EditProductModal;
