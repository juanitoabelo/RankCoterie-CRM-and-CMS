-- CreateIndex
CREATE INDEX "ListingCategory_categoryId_listingId_idx" ON "ListingCategory"("categoryId", "listingId");

-- CreateIndex
CREATE INDEX "ListingRegion_regionId_listingId_idx" ON "ListingRegion"("regionId", "listingId");

-- CreateIndex
CREATE INDEX "Listing_tenantId_isLandingPage_createdAt_idx" ON "Listing"("tenantId", "isLandingPage", "createdAt");
