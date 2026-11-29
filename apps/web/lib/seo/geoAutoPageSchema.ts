import { buildGeoAutoSchema } from "./geoAutoSchema";
import { loadPublicCompanyIdentity } from "./publicCompanyIdentity";
import { jsonLdHtml } from "./geoCategorySeo";

export type GeoAutoPageSchemaInput = {
  page: {
    url: string;
    name: string;
    description: string;
  };
  breadcrumbs: Array<{ name: string; url: string }>;
  itemLists?: Array<{
    name: string;
    description: string;
    items: Array<{ name: string; url: string }>;
  }>;
  faqs?: Array<{ q: string; a: string }>;
  customSchema?: unknown;
};

export async function geoAutoJsonLdHtml(input: GeoAutoPageSchemaInput): Promise<string> {
  const organization = await loadPublicCompanyIdentity();
  return jsonLdHtml(buildGeoAutoSchema({ ...input, organization }));
}
