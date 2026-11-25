// src/compnents/product-component/ProductCardView.tsx

import { useEffect, useState } from "react";
import { Button, Card, Pagination, notification, Tooltip, Tag, Popconfirm } from "antd";
import {
  QuestionCircleOutlined,
  CheckCircleFilled,
  ClockCircleFilled,
  CloseCircleFilled,
  FileImageOutlined,
  EditOutlined,
  CheckOutlined,
} from "@ant-design/icons";
import { useData } from "../../store/dataContext";
import EditProductModal from "./EditProductModal";
import styles from "./productCardViewStyle.module.scss";
import { getMainStatusDescription, getProductStatusInfo } from "../../utils/statusConstants";
import { Product, updateProduct, approveProduct, rejectProductEdit } from "../../api/product";

const { Meta } = Card;

const ProductCardView: React.FC<{ filters: Record<string, string | undefined | number> }> = ({ filters }) => {
  const { data, fetchData } = useData();
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage] = useState(12);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [originalProduct, setOriginalProduct] = useState<Product | null>(null);
  const [targetProductId, setTargetProductId] = useState<string>("");

  const username = localStorage.getItem("username");

  const fetchFilteredData = (page: number) => {
    fetchData({ page: `${page}`, limit: `${productsPerPage}`, ...filters });
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchData({ page: "1", limit: `${productsPerPage}`, ...filters });
  }, [filters]);

  useEffect(() => {
    fetchFilteredData(currentPage);
  }, [currentPage]);

  const handleEdit = (product: Product) => {
    setTargetProductId(product._id);
    setOriginalProduct(product); // نگهداری دیتای جدول اصلی

    // اگر محصول معلق است و رکورد ویرایش دارد، فرم با دیتای product_edit پر شود
    if (product.status === "SUSPENDED" && product.edit) {
      setSelectedProduct({
        ...product.edit,
        _id: product._id,
        id: product.id,
        status: product.status,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      } as Product);
    } else {
      setSelectedProduct(product);
    }

    setIsModalVisible(true);
  };

  const handleSave = async () => {
    try {
      if (selectedProduct && targetProductId) {
        const productToSave = {
          ...selectedProduct,
          monitor: username || "unknown",
          main_data_status: 2,
        };

        await updateProduct(targetProductId, productToSave);

        notification.success({
          message: "ویرایش موفق",
          description: "تغییرات با موفقیت ثبت شد.",
        });

        setIsModalVisible(false);
        fetchFilteredData(currentPage);
      }
    } catch (error) {
      notification.error({
        message: "خطا در ذخیره‌سازی",
        description: "ثبت اطلاعات محصول انجام نشد.",
      });
    }
  };

  const handleApproveFromModal = async () => {
    try {
      if (selectedProduct && targetProductId) {
        const payload = {
          ...selectedProduct,
          monitor: username || "unknown",
          main_data_status: 2,
        };

        await approveProduct(targetProductId, payload);

        notification.success({
          message: "تایید نهایی انجام شد",
          description: "محصول با مقادیر فعلی به وضعیت تایید شده (APPROVED) تغییر یافت.",
        });

        setIsModalVisible(false);
        fetchFilteredData(currentPage);
      }
    } catch (error) {
      notification.error({
        message: "خطا در تایید نهایی",
        description: "تایید نهایی محصول انجام نشد.",
      });
    }
  };

  const handleQuickApprove = async (product: Product) => {
    try {
      await approveProduct(product._id, {});
      notification.success({
        message: "تایید نهایی موفق",
        description: `محصول «${product.product_name || ""}» تایید نهایی شد.`,
      });
      fetchFilteredData(currentPage);
    } catch (error) {
      notification.error({
        message: "خطا",
        description: "عملیات تایید نهایی با خطا مواجه شد.",
      });
    }
  };

  const handleRejectEdit = async () => {
    try {
      if (targetProductId) {
        await rejectProductEdit(targetProductId);
        notification.info({
          message: "ویرایش رد شد",
          description: "تغییرات در انتظار حذف شد و محصول به وضعیت تایید شده بازگشت.",
        });
        setIsModalVisible(false);
        fetchFilteredData(currentPage);
      }
    } catch (error) {
      notification.error({
        message: "خطا",
        description: "رد کردن ویرایش انجام نشد.",
      });
    }
  };

  const handleFillAllFromOriginal = () => {
    if (originalProduct) {
      setSelectedProduct({ ...originalProduct });
      notification.info({
        message: "مقادیر اصلی بارگذاری شد",
        description: "تمامی فیلدهای فرم با دیتای اصلی پر شدند.",
      });
    }
  };




  const handleChangeInput = (key: string, value: any) => {
    if (selectedProduct) {
      if (key === "cluster" && value === "") {
        setSelectedProduct({ ...selectedProduct, [key]: value, child_cluster: "" });
      } else {
        setSelectedProduct({ ...selectedProduct, [key]: value });
      }
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div style={{ width: "100%" }}>
      <div className={styles.flexContainer}>
        {data?.data?.map((product: Product, index: number) => {
          if (!product) return null;

          const displayBarcode = product.barcode
            ? String(product.barcode).replace(/\.0$/, "")
            : "---";

          const statusInfo = getProductStatusInfo(product.status);

          const renderStatusIcon = () => {
            switch (product.status) {
              case "APPROVED":
                return <CheckCircleFilled style={{ color: statusInfo.color }} />;
              case "SUSPENDED":
                return <ClockCircleFilled style={{ color: statusInfo.color }} />;
              case "NOT_APPROVED":
                return <CloseCircleFilled style={{ color: statusInfo.color }} />;
              default:
                return null;
            }
          };

          const cardImageUrl = product.picture_old
            ? product.picture_old
            : product.picture_new
            ? (product.picture_new.startsWith("http://") || product.picture_new.startsWith("https://")
                ? product.picture_new
                : `${import.meta.env.VITE_API_BASE_URL}/product/image/mainpic/${encodeURIComponent(product.picture_new)}`)
            : undefined;

          return (
            <Card
              key={product._id || product.barcode || index}
              hoverable
              className={styles.card}
              cover={
                <div className={styles.cardCover}>
                  {product.status && (
                    <div
                      style={{
                        position: "absolute",
                        top: 10,
                        right: 10,
                        zIndex: 10,
                        backgroundColor: "rgba(255, 255, 255, 0.95)",
                        padding: "4px 10px",
                        borderRadius: "20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        color: statusInfo.color,
                        boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
                        border: `1px solid ${statusInfo.color}`,
                      }}
                    >
                      {renderStatusIcon()}
                      <span>{statusInfo.label}</span>
                    </div>
                  )}
                  {cardImageUrl ? (
                    <img
                      alt={product.product_name || "عکس محصول"}
                      src={cardImageUrl}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className={styles.noImageContainer}>
                      <FileImageOutlined />
                      <p>عکس محصول موجود نیست</p>
                    </div>
                  )}
                </div>
              }
            >
              <Meta
                title={
                  <div className={styles.productTitle}>
                    <span>{product.product_name || "بدون نام"}</span>
                  </div>
                }
                description={
                  <div className={styles.metaDescription}>
                    <div>بارکد: {displayBarcode}</div>
                    <div>
                      وضعیت سیستم:
                      <Tag
                        style={{
                          marginRight: 6,
                          color: statusInfo.color,
                          borderColor: statusInfo.color,
                          backgroundColor: statusInfo.badgeColor,
                        }}
                      >
                        {statusInfo.label}
                      </Tag>
                    </div>
                    <div>
                      وضعیت داده‌های اصلی: {product.main_data_status ?? "نامشخص"}
                      {product.main_data_status !== undefined &&
                        getMainStatusDescription(product.main_data_status) !== "نامشخص" && (
                          <span style={{ fontSize: "11px", color: "#666", marginRight: "4px" }}>
                            ({getMainStatusDescription(product.main_data_status)})
                          </span>
                        )}
                    </div>
                    <div>وضعیت داده‌های اضافی: {product.extra_data_status ?? "نامشخص"}</div>
                  </div>
                }
              />

              <div className={styles.cardButtonContainer} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <Button type="primary" onClick={() => handleEdit(product)} icon={<EditOutlined />}>
                  مشاهده یا ویرایش
                </Button>

                <Popconfirm
                  title="تایید نهایی محصول"
                  description={
                    product.status === "SUSPENDED"
                      ? "آیا مطمئن هستید؟ ویرایش‌های در انتظار روی محصول اعمال و محصول تایید می‌شود."
                      : "آیا از تغییر وضعیت این محصول به «تایید شده» مطمئن هستید؟"
                  }
                  onConfirm={() => handleQuickApprove(product)}
                  okText="بله، تایید شود"
                  cancelText="انصراف"
                >
                  <Button
                    icon={<CheckOutlined />}
                    style={{
                      backgroundColor: "#52c41a",
                      borderColor: "#52c41a",
                      color: "#fff",
                    }}
                  >
                    تایید نهایی
                  </Button>
                </Popconfirm>
              </div>
            </Card>
          );
        })}
      </div>

      <div className={styles.paginationContainer}>
        <div className={styles.paginationWrapper}>
          <Tooltip title={`تعداد کل محصولات: ${data?.totalProducts || 0}`}>
            <QuestionCircleOutlined className={styles.infoIcon} />
          </Tooltip>
          <Pagination
            current={currentPage}
            total={Number(data?.totalProducts) || 0}
            pageSize={productsPerPage}
            onChange={handlePageChange}
            showSizeChanger={false}
          />
        </div>
      </div>

      <EditProductModal
        visible={isModalVisible}
        product={selectedProduct}
        originalProduct={originalProduct}
        onCancel={() => setIsModalVisible(false)}
        onSave={handleSave}
        onApprove={handleApproveFromModal}
        onRejectEdit={handleRejectEdit} // <--- این خط را اضافه کن
        onFillAllOriginal={handleFillAllFromOriginal}
        onChange={handleChangeInput}
      />
    </div>
  );
};

export default ProductCardView;