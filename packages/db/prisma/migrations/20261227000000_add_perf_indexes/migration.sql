-- CreateIndex
CREATE INDEX "Listing_tenantId_status_createdAt_idx" ON "Listing"("tenantId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "HeaderFooterAssignment_tenantId_pageId_idx" ON "HeaderFooterAssignment"("tenantId", "pageId");

-- CreateIndex
CREATE INDEX "HeaderFooterAssignment_tenantId_pageType_idx" ON "HeaderFooterAssignment"("tenantId", "pageType");

-- CreateIndex
CREATE INDEX "PageLayoutAssignment_tenantId_pageId_idx" ON "PageLayoutAssignment"("tenantId", "pageId");

-- CreateIndex
CREATE INDEX "PageLayoutAssignment_tenantId_pageType_idx" ON "PageLayoutAssignment"("tenantId", "pageType");

-- CreateIndex
CREATE INDEX "Page_tenantId_isHomepage_status_idx" ON "Page"("tenantId", "isHomepage", "status");
