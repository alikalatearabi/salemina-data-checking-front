import { 
  QuestionCircleOutlined, 
  SearchOutlined,
  ClearOutlined,
  ScanOutlined,
  ImportOutlined
} from "@ant-design/icons";
import { Button, Input, Popover, Select } from "antd";
import { useState, useEffect } from "react";
import styles from "./FilterList.module.scss";
import apiClient from "../../api";
import { getMainStatusLabel } from "../../utils/statusConstants";


const FilterList: React.FC<{ onApplyFilters: (filters: Record<string, string | number | undefined>) => void }> = ({ onApplyFilters }) => {
    const [importer, setImporter] = useState<string>("");
    const [barcode, setBarcode] = useState<string>("");
    const [mainDataStatus, setMainDataStatus] = useState<number | undefined>(undefined);
    const [extraDataStatus, setExtraDataStatus] = useState<number | undefined>(undefined);
    const [cluster, setCluster] = useState<string | undefined>(undefined);
    const [childCluster, setChildCluster] = useState<string | undefined>(undefined);

    const [mainStatusOptions, setMainStatusOptions] = useState<number[]>([]);
    const [extraStatusOptions, setExtraStatusOptions] = useState<number[]>([]);
    const [clusters, setClusters] = useState<string[]>([]);
    const [childClusters, setChildClusters] = useState<string[]>([]);
    const [isLoadingClusters, setIsLoadingClusters] = useState<boolean>(false);
    const [isLoadingChildClusters, setIsLoadingChildClusters] = useState<boolean>(false);
    const [isLoadingStatuses, setIsLoadingStatuses] = useState<boolean>(false);
    const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
    const [status, setStatus] = useState<string | undefined>(undefined);

    useEffect(() => {
        const fetchInitialData = async () => {
            setIsLoadingClusters(true);
            setIsLoadingStatuses(true);
            try {
                const [clustersRes, statusesRes] = await Promise.all([
                    apiClient.get('/admin/distinct-clusters'),
                    apiClient.get('/admin/distinct-statuses')
                ]);

                const list = (clustersRes.data.clusters || []).filter((c: string) => c && c.trim() !== "");
                setClusters(list);

                setMainStatusOptions(statusesRes.data.mainStatuses || []);
                setExtraStatusOptions(statusesRes.data.extraStatuses || []);
            } catch (error) {
                console.error("Error fetching initial filter data:", error);
            } finally {
                setIsLoadingClusters(false);
                setIsLoadingStatuses(false);
            }
        };

        fetchInitialData();
    }, []);

    useEffect(() => {
        if (cluster && cluster.trim() !== "") {
            const fetchChildClusters = async () => {
                setIsLoadingChildClusters(true);
                try {
                    const response = await apiClient.get('/admin/distinct-child-clusters', {
                        params: { cluster: cluster.trim() },
                    });
                    const list = (response.data.childClusters || []).filter((cc: string) => cc && cc.trim() !== "");
                    setChildClusters(list);
                } catch (error) {
                    console.error("Error fetching child clusters:", error);
                    setChildClusters([]);
                } finally {
                    setIsLoadingChildClusters(false);
                }
            };

            fetchChildClusters();
        } else {
            setChildClusters([]);
            setChildCluster(undefined);
        }
    }, [cluster]);

    const handleClusterSelectChange = (value?: string) => {
        setCluster(value);
        setChildCluster(undefined);
    };

    const searchDataHandler = () => {
        onApplyFilters({
            importer: importer.trim() || undefined,
            barcode: barcode.trim() || undefined, 
            main_data_status: mainDataStatus,
            extra_data_status: extraDataStatus,
            cluster: cluster || undefined,
            child_cluster: childCluster || undefined,
            status:status,
        });
    };

    const clearFilters = () => {
        setImporter("");
        setBarcode("");
        setMainDataStatus(undefined);
        setExtraDataStatus(undefined);
        setCluster(undefined);
        setChildCluster(undefined);
        setChildClusters([]);
        onApplyFilters({});
        setStatus(undefined);
    };

    return (
        <div className={styles.filterList}>
            <div className={styles.header}>
                <Button onClick={() => setIsCollapsed(!isCollapsed)} className={styles.collapseButton}>
                    {isCollapsed ? "نمایش فیلترها" : "پنهان کردن فیلترها"}
                </Button>
                <div className={styles.helpIcon}>
                    <Popover content={PopoverContent} title={null} trigger="hover">
                        <QuestionCircleOutlined />
                    </Popover>
                </div>
            </div>
            <div className={`${styles.filtersSection} ${isCollapsed ? styles.collapsed : ""}`}>
                <div className={styles.filtersWrapper}>
                    <div className={styles.filterItem}>
                        <Input
                            placeholder="نام واردکننده"
                            value={importer}
                            onChange={(e) => setImporter(e.target.value)}
                            className={styles.filterInput}
                            aria-label="نام واردکننده"
                            prefix={<ImportOutlined style={{ color: '#a0aec0', marginLeft: 8 }} />}
                        />
                    </div>
                    <div className={styles.filterItem}>
                        <Input
                            placeholder="بارکد محصول"
                            value={barcode}
                            onChange={(e) => setBarcode(e.target.value)}
                            className={styles.filterInput}
                            aria-label="بارکد محصول"
                            prefix={<ScanOutlined style={{ color: '#a0aec0', marginLeft: 8 }} />}
                        />
                    </div>
                    <div className={styles.filterItem}>
                        <Select
                            placeholder="وضعیت داده اصلی"
                            value={mainDataStatus}
                            onChange={(value: number) => setMainDataStatus(value)}
                            className={styles.filterSelect}
                            allowClear
                            showSearch
                            loading={isLoadingStatuses}
                            filterOption={(input, option) =>
                                (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                            }
                            options={mainStatusOptions.map((status) => ({
                                value: status,
                                label: getMainStatusLabel(status)
                            }))}
                        />
                    </div>
                    <div className={styles.filterItem}>
                        <Select
                            placeholder="وضعیت داده اضافی"
                            value={extraDataStatus}
                            onChange={(value: number) => setExtraDataStatus(value)}
                            className={styles.filterSelect}
                            allowClear
                            showSearch
                            loading={isLoadingStatuses}
                            options={extraStatusOptions.map((status) => ({
                                value: status,
                                label: String(status)
                            }))}
                        />
                    </div>
                    <div className={styles.filterItem}>
                        <Select
                            placeholder="انتخاب خوشه (دسته‌بندی)"
                            value={cluster}
                            onChange={handleClusterSelectChange}
                            className={styles.filterSelect}
                            allowClear
                            showSearch
                            loading={isLoadingClusters}
                            filterOption={(input, option) => (option?.label ?? "").toLowerCase().includes(input.toLowerCase())}
                            options={clusters.map((c) => ({ value: c, label: c }))}
                        />
                    </div>

                    <div className={styles.filterItem}>
                        <Select
                            placeholder={cluster ? "انتخاب زیر خوشه" : "ابتدا خوشه را انتخاب کنید"}
                            value={childCluster}
                            onChange={(value: string) => setChildCluster(value)}
                            className={styles.filterSelect}
                            allowClear
                            showSearch
                            disabled={!cluster || isLoadingChildClusters} 
                            loading={isLoadingChildClusters}
                            filterOption={(input, option) => (option?.label ?? "").toLowerCase().includes(input.toLowerCase())}
                            options={childClusters.map((cc) => ({ value: cc, label: cc }))}
                        />
                    </div>
                    <div className={styles.filterItem}>
                        <Select
                            placeholder="وضعیت تایید محصول"
                            value={status}
                            onChange={(val) => setStatus(val)}
                            className={styles.filterSelect}
                            allowClear
                            options={[
                                { value: "APPROVED", label: "تأیید شده (APPROVED)" },
                                { value: "SUSPENDED", label: "معلق / در انتظار (SUSPENDED)" },
                                { value: "NOT_APPROVED", label: "تأیید نشده (NOT_APPROVED)" },
                            ]}
                        />
                    </div>
                </div>
                <div className={styles.buttonContainer}>
                    <Button className={styles.searchButton} onClick={searchDataHandler} icon={<SearchOutlined />}>
                        جست و جو
                    </Button>
                    <Button className={styles.clearButton} onClick={clearFilters} icon={<ClearOutlined />}>
                        پاک کردن فیلترها
                    </Button>
                </div>
            </div>
        </div>
    );
};

const PopoverContent = (
    <div style={{ fontSize: "14px", padding: "8px 4px" }}>
        برای برگشت تمام داده ها، بدون فیلتر جست و جو کنید
    </div>
);

export default FilterList;