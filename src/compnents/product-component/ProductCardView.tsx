import { useEffect, useState } from "react";
import { Button, Card, Pagination, notification, Tooltip, Badge } from "antd";
import { QuestionCircleOutlined, CheckCircleFilled, FileImageOutlined, EditOutlined } from "@ant-design/icons";
import { Product, getPrimaryProductImage, updateProduct } from "../../api/product";
import { useData } from "../../store/dataContext";
import EditProductModal from "./EditProductModal";
import ProductImage from "./ProductImage";
import styles from "./productCardViewStyle.module.scss";
import { getMainStatusDescription } from "../../utils/statusConstants";

const { Meta } = Card;

const ProductCardView: React.FC<{ filters: Record<string, string | undefined | number> }> = ({ filters }) => {
    const { data, fetchData } = useData();
    const [currentPage, setCurrentPage] = useState(1);
    const [productsPerPage] = useState(12);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    //const [originalBarcode, setOriginalBarcode] = useState<string | number>("");
    
    const username = localStorage.getItem("username");

    const [targetProductId, setTargetProductId] = useState<string>("");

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
    setSelectedProduct(product);
    setTargetProductId(product._id);
    setIsModalVisible(true);
};

    const handleSave = async () => {
    try {
        if (selectedProduct && targetProductId) {
            const productToSave = { 
                ...selectedProduct, 
                monitor: username || "unknown",
                main_data_status: 2 
            };

            await updateProduct(targetProductId, productToSave);
            
            notification.success({
                message: "ویرایش موفق",
                description: "اطلاعات محصول با موفقیت ذخیره شد.",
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

    const handleChangeInput = (key: string, value: any) => {
        if (selectedProduct) {
            if (key === 'cluster' && value === "") {
                setSelectedProduct({ ...selectedProduct, [key]: value, "child_cluster": "" });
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

                    const primaryImage = getPrimaryProductImage(product);
                    const displayBarcode = product.barcode
                        ? String(product.barcode).replace(/\.0$/, '')
                        : "---";
                    const isChecked = Number(product.main_data_status) === 2;

                    return (
                    <Card
                        key={product._id || product.barcode || index}
                        hoverable
                        className={styles.card}
                        cover={
                            <div className={styles.cardCover}>
                                {isChecked && (
                                    <Badge
                                        count={<CheckCircleFilled style={{ color: '#52c41a' }} />}
                                        className={styles.checkedBadge}
                                    />
                                )}
                                {primaryImage ? (
                                    <ProductImage
                                        src={primaryImage}
                                        alt={product.product_name}
                                        onLoadError={() => {}}
                                        fallback={
                                            <div className={styles.noImageContainer}>
                                                <FileImageOutlined />
                                                <p>عکس محصول موجود نیست</p>
                                            </div>
                                        }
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
                                    {isChecked && (
                                        <span className={styles.checkedStatus}>
                                            <CheckCircleFilled style={{ color: '#52c41a' }} /> Checked
                                        </span>
                                    )}
                                </div>
                            }
                            description={
                                <div className={styles.metaDescription}>
                                    <div>بارکد: {displayBarcode}</div>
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
                        <div className={styles.cardButtonContainer}>
                            <Button type="primary" onClick={() => handleEdit(product)} icon={<EditOutlined />}>
                                مشاهده یا ویرایش
                            </Button>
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
                onCancel={() => setIsModalVisible(false)}
                onSave={handleSave}
                onChange={handleChangeInput}
            />
        </div>
    );
};

export default ProductCardView;