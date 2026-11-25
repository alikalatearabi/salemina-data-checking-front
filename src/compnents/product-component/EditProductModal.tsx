// src/compnents/product-component/EditProductModal.tsx

import React, { useEffect, useState } from "react";
import moment from "moment-jalaali";
import { Modal, Input, Button, Select, Typography, InputNumber, Alert, Tag } from "antd";

import { Product } from "../../api/product";
import styles from "./EditProductModal.module.scss";
import {
  CloseOutlined,
  CheckOutlined,
  SwapOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import apiClient from "../../api";

const { Title } = Typography;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const imageFields = [
  { key: "picture_old", label: "Old Picture", bucket: "" },
  { key: "picture_new", label: "New Picture", bucket: "mainpic" },
  { key: "picture_main_info", label: "Main Info Picture", bucket: "images" },
  { key: "picture_extra_info", label: "Extra Info Picture", bucket: "extrapic" },
];

const resolveImageUrl = (value?: string, bucket?: string): string | undefined => {
  if (!value || !value.trim()) return undefined;
  const trimmed = value.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (bucket) {
    return `${API_BASE_URL}/product/image/${bucket}/${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
};


interface EditProductModalProps {
  visible: boolean;
  product: Product | null;
  originalProduct?: Product | null;
  onCancel: () => void;
  onSave: () => void;
  onApprove?: () => void;
  onRejectEdit?: () => void;
  onFillAllOriginal?: () => void;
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
  { key: "per_ext", label: "Per Ext" },
  { key: "calorie_ext", label: "Calorie Ext" },
  { key: "cal_fat", label: "Cal Fat" },
  { key: "unsaturated_fat", label: "Unsaturated Fat" },
  { key: "trans_fat", label: "Trans Fat" },
  { key: "salt_ext", label: "Salt Ext" },
];


const EditProductModal: React.FC<EditProductModalProps> = ({
  visible,
  product,
  originalProduct,
  onCancel,
  onSave,
  onApprove,
  onRejectEdit,
  onFillAllOriginal,
  onChange,
}) => {
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [clusters, setClusters] = useState<string[]>([]);
  const [childClusters, setChildClusters] = useState<string[]>([]);
  const [selectedCluster, setSelectedCluster] = useState<string | null>(null);
  const [selectedChildCluster, setSelectedChildCluster] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 576);
  const [isTablet, setIsTablet] = useState(window.innerWidth <= 992 && window.innerWidth > 576);

  const isSuspendedWithEdit =
    originalProduct?.status === "SUSPENDED" && Boolean(originalProduct?.edit);

  useEffect(() => {
    if (visible && product) {
      setSelectedCluster(product.cluster || null);
      setSelectedChildCluster(product.child_cluster || null);
      apiClient.get('/admin/distinct-clusters')
        .then((response) => {
          if (response.data && Array.isArray(response.data.clusters)) {
            const filteredClusters = response.data.clusters.filter(
              (c: string) => c && c.trim() !== ""
            );
            setClusters(filteredClusters);
          }
        })
        .catch((error) => console.error("Error fetching clusters:", error));
    }
  }, [visible, product?.cluster, product?.child_cluster]);

  useEffect(() => {
    if (selectedCluster) {
      apiClient.get('/admin/distinct-child-clusters', { params: { cluster: selectedCluster } })
        .then((response) => {
          if (response.data && Array.isArray(response.data.childClusters)) {
            setChildClusters(response.data.childClusters);
          }
        })
        .catch((error) => {
          console.error("Error fetching child clusters:", error);
        });
    } else {
      setChildClusters([]);
    }
  }, [selectedCluster]);

  const handleClusterChange = (value: string | string[]) => {
    const newValue = Array.isArray(value) ? value[0] : value;
    if (newValue) {
      if (!clusters.includes(newValue)) {
        setClusters([...clusters, newValue]);
      }
      setSelectedCluster(newValue);
      onChange("cluster", newValue);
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

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setImageModalVisible(true);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
    setImageModalVisible(false);
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 576);
      setIsTablet(window.innerWidth <= 992 && window.innerWidth > 576);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <>
      <Modal
        width={isMobile ? "95%" : isTablet ? "90%" : "90%"}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Title level={isMobile ? 5 : 4} style={{ margin: 0 }}>
              Edit Product Details
            </Title>
            {isSuspendedWithEdit && (
              <Tag color="orange" style={{ fontSize: 13, padding: "2px 10px" }}>
                معلق - نمایش داده‌های Product Edit و اصلی
              </Tag>
            )}
          </div>
        }
        open={visible}
        onCancel={onCancel}
        footer={[
          <Button key="cancel" onClick={onCancel} className={styles.cancelButton}>
            انصراف
          </Button>,
          isSuspendedWithEdit && onRejectEdit && (
            <Button
              key="reject-edit"
              danger
              type="primary"
              icon={<CloseOutlined />}
              onClick={onRejectEdit}
              style={{
                height: 40,
                padding: "0 20px",
                fontWeight: 600,
              }}
            >
              رد ویرایش (بازگشت به دیتای اصلی)
            </Button>
          ),
          <Button key="save" type="primary" onClick={onSave} className={styles.saveButton}>
            ذخیره تغییرات
          </Button>,
          onApprove && (
            <Button
              key="approve"
              type="primary"
              icon={<CheckOutlined />}
              onClick={onApprove}
              style={{
                backgroundColor: "#52c41a",
                borderColor: "#52c41a",
                height: 40,
                padding: "0 20px",
                fontWeight: 600,
              }}
            >
              تایید نهایی (Approved)
            </Button>
          ),
        ]}
        destroyOnClose
        centered
        styles={{ body: { padding: isMobile ? "12px" : "20px" } }}
        style={{ top: isMobile ? 10 : 20 }}
      >
        {isSuspendedWithEdit && (
          <Alert
            type="warning"
            showIcon
            icon={<ExclamationCircleOutlined />}
            style={{ marginBottom: 16, direction: "rtl" }}
            message="این محصول در وضعیت معلق (SUSPENDED) قرار دارد"
            description={
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <span>
                  فیلدهای فرم با داده‌های ثبت‌شده در <b>product_edit</b> پر شده‌اند. زیر هر فیلد می‌توانید مقدار اصلی فعلی را ببینید و در صورت نیاز جایگزین کنید.
                </span>
                {onFillAllOriginal && (
                  <Button size="small" icon={<SwapOutlined />} onClick={onFillAllOriginal}>
                    پر کردن همه با دیتای اصلی
                  </Button>
                )}
              </div>
            }
          />
        )}

        {product && (
          <div className={styles.editProductContainer}>
            <div className={styles.imagesColumn}>
              {imageFields.map(({ key, label, bucket }) => {
                const editImg = resolveImageUrl(product[key as keyof Product] as string | undefined, bucket);
                const origImg = resolveImageUrl(originalProduct?.[key as keyof Product] as string | undefined, bucket);
                const rawOrig = originalProduct?.[key as keyof Product] as string | undefined;
                const hasDiffImg = isSuspendedWithEdit && origImg && origImg !== editImg;

                return (
                  <div key={key} className={styles.imageField} style={{ height: hasDiffImg ? "auto" : undefined }}>
                    <h4>{label}</h4>
                    {editImg ? (
                      <img
                        src={editImg}
                        alt={label}
                        className={styles.image}
                        onClick={() => handleImageClick(editImg)}
                      />
                    ) : (
                      <div className={styles.noImage}>No Image Available</div>
                    )}

                    {/* نمایش تصویر اصلی اگر با تصویر ویرایش شده متفاوت باشد */}
                    {hasDiffImg && (
                      <div
                        style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTop: "1px dashed #d9d9d9",
                          textAlign: "center",
                        }}
                      >
                        <div style={{ fontSize: 11, color: "#fa8c16", marginBottom: 4 }}>
                          تصویر اصلی فعلی:
                        </div>
                        <img
                          src={origImg}
                          alt={`${label} original`}
                          style={{
                            width: "100%",
                            height: 90,
                            objectFit: "contain",
                            cursor: "pointer",
                            borderRadius: 6,
                          }}
                          onClick={() => handleImageClick(origImg)}
                        />
                        <Button
                          size="small"
                          type="link"
                          onClick={() => onChange(key, rawOrig || "")}
                          style={{ fontSize: 11, padding: 0 }}
                        >
                          جایگزینی با تصویر اصلی
                        </Button>
                      </div>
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

                {/* ۲. جزئیات محصول و ارزش غذایی */}
                <div className={styles.sectionDivider}>Additional Details</div>
                {ALL_PRODUCT_FIELDS.filter((f) => f.key !== "barcode").map((field) =>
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
        styles={{
          body: { padding: 0, backgroundColor: "transparent" },
          mask: { backgroundColor: "rgba(0, 0, 0, 0.85)" },
        }}
        style={{ top: isMobile ? 10 : 20 }}
        closeIcon={
          <Button
            type="text"
            icon={<CloseOutlined />}
            style={{
              color: "white",
              fontSize: isMobile ? "16px" : "18px",
              position: "absolute",
              top: 10,
              right: 10,
              zIndex: 1000,
              background: "rgba(0, 0, 0, 0.2)",
              borderRadius: "50%",
              width: isMobile ? "32px" : "36px",
              height: isMobile ? "32px" : "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          />
        }
      >
        {selectedImage && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "20px",
              height: "80vh",
              width: "100%",
            }}
          >
            <img
              src={selectedImage}
              alt="Enlarged"
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                borderRadius: "8px",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.1)",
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
    const origRawValue = (originalProduct as any)?.[key];

    const currentStr = rawValue !== undefined && rawValue !== null ? String(rawValue) : "";
    const origStr = origRawValue !== undefined && origRawValue !== null ? String(origRawValue) : "";
    const isDifferent = isSuspendedWithEdit && currentStr !== origStr;

    const handleUseOriginal = () => {
      if (isNumeric) {
        onChange(key, origRawValue !== null && origRawValue !== undefined && origRawValue !== "" ? Number(origRawValue) : "");
      } else {
        onChange(key, origStr);
      }
    };

    return (
      <div key={key} className={styles.field}>
        <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{labelText || key.replace(/_/g, " ")}</span>
          {isDifferent && (
            <Tag color="orange" style={{ fontSize: 10, margin: 0 }}>
              تغییر یافته
            </Tag>
          )}
        </label>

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
            value={currentStr}
            placeholder={`وارد کردن ${labelText || key}`}
            onChange={(e) => onChange(key, e.target.value)}
          />
        )}

        {/* نمایش دیتای جدول اصلی در حالت معلق */}
        {isSuspendedWithEdit && (
          <div
            style={{
              marginTop: 4,
              padding: "4px 8px",
              borderRadius: 6,
              backgroundColor: isDifferent ? "#fff7e6" : "#f5f5f5",
              border: isDifferent ? "1px dashed #ffa940" : "1px solid #e8e8e8",
              fontSize: 12,
              direction: "rtl",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span style={{ color: "#595959", wordBreak: "break-word" }}>
              <b>دیتای اصلی:</b> {origStr !== "" ? origStr : "خالی (null)"}
            </span>
            {isDifferent && (
              <Button
                type="link"
                size="small"
                onClick={handleUseOriginal}
                style={{ fontSize: 11, padding: 0, height: "auto", flexShrink: 0 }}
              >
                جایگزینی
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }
};

export default EditProductModal;