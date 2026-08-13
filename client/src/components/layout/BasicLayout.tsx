import { Box, Typography } from "@mui/material";
import { useState, useRef, useEffect } from "react";
import { SideNav } from "./SideNav";
import { TopAppBar } from "./TopAppBar";
import { MainContainer } from "./MainContainer";
import Requisitions from "../../pages/recruiting/requisitions/Requisitions";
import { TalentPipeline } from "../../pages/recruiting/talent-pipeline/TalentPipeline";
import AdminPage from "../../pages/recruiting/admin/AdminPage";
import OfferApprovals from "../../pages/recruiting/offer-approvals/OfferApprovals";
import RoleManagement from "../../pages/recruiting/role-management/RoleManagement";

function PlaceholderContent() {
  return (
    <Box data-testid="basic-layout__placeholder" sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      height: '100%',
      p: "var(--spacing-32)",
    }}>
      <Box data-testid="basic-layout__placeholder-card" sx={{ 
        border: 'var(--stroke-2) dashed var(--border-primary-soft)',
        borderRadius: 'var(--border-radius-12)',
        p: "var(--spacing-48)",
        textAlign: 'center',
        maxWidth: "var(--spacing-512)",
        backgroundColor: 'var(--background-neutral-subtle)',
      }}>
        <Box sx={{ mb: "var(--spacing-24)"}}>
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" stroke="var(--text-disabled)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Box>
        <Typography className="font-style-18" sx={{ 
          color: 'var(--text-neutral-hard)',
          mb: "var(--spacing-16)",
        }}>
          Main Content Area
        </Typography>
        <Typography className="font-style-11" sx={{ 
          color: 'var(--text-neutral-main)',
          mb: "var(--spacing-16)",
        }}>
          This section is ready for detailed implementation
        </Typography>
        <Typography className="font-style-9" sx={{ 
          color: 'var(--text-disabled)',
        }}>
          Content will include widgets, real-time monitoring, and management tools
        </Typography>
      </Box>
    </Box>
  );
}

function UnderConstructionContent({ testIdPrefix, title }: { testIdPrefix: string; title: string }) {
  return (
    <Box data-testid={`${testIdPrefix}__under-construction`} sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      p: "var(--spacing-32)",
    }}>
      <Box data-testid={`${testIdPrefix}__under-construction-card`} sx={{
        border: 'var(--stroke-2) dashed var(--border-primary-soft)',
        borderRadius: 'var(--border-radius-12)',
        p: "var(--spacing-48)",
        textAlign: 'center',
        maxWidth: "var(--spacing-512)",
        backgroundColor: 'var(--background-neutral-subtle)',
      }}>
        <Typography className="font-style-18" sx={{
          color: 'var(--text-neutral-hard)',
          mb: "var(--spacing-16)",
        }}>
          {title}
        </Typography>
        <Typography className="font-style-11" sx={{
          color: 'var(--text-neutral-main)',
        }}>
          Under construction
        </Typography>
      </Box>
    </Box>
  );
}

export function AppLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedPage, setSelectedPage] = useState<string>("recruiting");
  const [initialRequisitionId, setInitialRequisitionId] = useState<string | null>(null);
  const [pipelineReturnReqId, setPipelineReturnReqId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [hiddenByPanel, setHiddenByPanel] = useState(false);
  const prevPageRef = useRef<string>("recruiting");
  // Sidebar auto-collapse while the candidate detail panel is open: remember
  // the user's prior collapse state and restore it when the panel closes.
  const panelOpenRef = useRef(false);
  const preCollapseRef = useRef(false);

  const handleDetailPanelOpen = (open: boolean) => {
    setHiddenByPanel(open);
    if (open && !panelOpenRef.current) {
      preCollapseRef.current = isCollapsed;
      setIsCollapsed(true);
    } else if (!open && panelOpenRef.current) {
      setIsCollapsed(preCollapseRef.current);
    }
    panelOpenRef.current = open;
  };

  useEffect(() => {
    if (selectedPage === "recruiting" && prevPageRef.current === "talent-pipeline") {
      setRefreshTrigger((prev) => prev + 1);
    }
    prevPageRef.current = selectedPage;
  }, [selectedPage]);

  const handlePageChange = (pageId: string) => {
    setPipelineReturnReqId(null);
    setSelectedPage(pageId);
  };

  return (
    <Box data-testid="basic-layout__root" sx={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <SideNav
        collapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        selectedItem={selectedPage}
        onItemClick={handlePageChange}
      />

      <Box
        data-testid="basic-layout__content"
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          backgroundColor: "var(--background-paper-subtle)",
          borderTopLeftRadius: "var(--border-radius-24)",
          borderBottomLeftRadius: "var(--border-radius-24)",
        }}
      >
        {!(selectedPage === 'talent-pipeline' && hiddenByPanel) && (
          <TopAppBar
            isSecondaryCollapsed={isCollapsed}
          />
        )}
        <MainContainer>
          {selectedPage === "recruiting" ? <Requisitions refreshTrigger={refreshTrigger} onNavigateToTalentPipeline={(reqId) => { setInitialRequisitionId(reqId); setSelectedPage('talent-pipeline'); }} initialRequisitionId={initialRequisitionId} onInitialRequisitionConsumed={() => setInitialRequisitionId(null)} onReqIdDetailClose={() => { if (pipelineReturnReqId) { const reqId = pipelineReturnReqId; setPipelineReturnReqId(null); setInitialRequisitionId(reqId); setSelectedPage('talent-pipeline'); } }} /> : selectedPage === "talent-pipeline" ? <TalentPipeline initialRequisitionId={initialRequisitionId} onInitialRequisitionConsumed={() => setInitialRequisitionId(null)} onNavigateToRequisition={(reqId) => { setInitialRequisitionId(reqId); setPipelineReturnReqId(reqId); setSelectedPage('recruiting'); }} onDetailPanelOpen={handleDetailPanelOpen} /> : selectedPage === "approvals" ? <OfferApprovals /> : selectedPage === "admin" ? <AdminPage /> : selectedPage === "role-management" ? <RoleManagement /> : <PlaceholderContent />}
        </MainContainer>
      </Box>
    </Box>
  );
}

export { AppLayout as BasicLayout };
