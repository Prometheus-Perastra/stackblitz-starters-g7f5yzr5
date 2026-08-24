import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ImportRequest {
  url: string;
}

interface ExtractedProperty {
  title: string | null;
  price: number | null;
  location: string | null;
  address: string | null;
  property_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area_sqm: number | null;
  image_url: string | null;
  agency_name: string | null;
  agency_phone: string | null;
  source_name: string | null;
  source_url: string;
  raw_html: string;
  availability_text: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { url } = await req.json() as ImportRequest;

    if (!url || typeof url !== "string") {
      return new Response(
        JSON.stringify({ error: "URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Validate URL format
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid URL format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Detect portal from hostname
    const hostname = parsedUrl.hostname.toLowerCase();
    let sourceName: string | null = null;
    const portals = [
      "idealista.pt", "imovirtual.com", "casa.sapo.pt", "remax.pt",
      "era.pt", "century21.pt", "zome.pt", "supercasa.pt", "olx.pt", "imodata.pt",
    ];
    for (const p of portals) {
      if (hostname.includes(p)) {
        sourceName = p;
        break;
      }
    }
    if (!sourceName) sourceName = hostname;

    // Fetch the page
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    let response: Response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; AgencyMatchBot/1.0; +https://agencymatch.app)",
          "Accept": "text/html,application/xhtml+xml",
          "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.8",
        },
        redirect: "follow",
      });
    } catch (fetchErr) {
      clearTimeout(timeout);
      const msg = fetchErr instanceof Error ? fetchErr.message : "Network error";
      return new Response(
        JSON.stringify({ error: `Failed to fetch URL: ${msg}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    clearTimeout(timeout);

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: `Website returned status ${response.status}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const html = await response.text();

    // Extract property data from HTML using regex patterns
    const extracted = extractPropertyData(html, url, sourceName);

    return new Response(
      JSON.stringify({ success: true, data: extracted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

function extractPropertyData(html: string, sourceUrl: string, sourceName: string): ExtractedProperty {
  // Extract title from <title> tag or og:title meta tag
  const titleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1].trim()) : null;

  // Extract price — look for common patterns in Portuguese real estate sites
  const priceMatch =
    html.match(/<meta[^>]+property=["']product:price:amount["'][^>]+content=["']([\d.,]+)/i) ||
    html.match(/(?:pre[cç]o|price|valor)["'<>:\s]*([\d.,]+)\s*(?:€|EUR)/i) ||
    html.match(/(\d[\d.]*)\s*€/);
  let price: number | null = null;
  if (priceMatch) {
    const cleaned = priceMatch[1].replace(/\./g, "").replace(",", ".");
    price = parseFloat(cleaned);
    if (isNaN(price) || price < 1000) price = null;
  }

  // Extract location from og:title or meta tags
  const locationMatch =
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  let location: string | null = null;
  if (locationMatch) {
    const desc = locationMatch[1].toLowerCase();
    const cities = ["lisbon", "lisboa", "porto", "cascais", "sintra", "estoril", "almada", "oeiras", "coimbra", "faro", "madeira"];
    for (const city of cities) {
      if (desc.includes(city)) {
        location = city.charAt(0).toUpperCase() + city.slice(1);
        if (location === "Lisboa") location = "Lisbon";
        break;
      }
    }
  }

  // Extract bedrooms (quartos / bedrooms / T1-T6)
  const bedroomMatch =
    html.match(/(?:quartos|bedrooms|dormit[có]rios)["'<>:\s]*(\d)/i) ||
    html.match(/\bT(\d)\b/i);
  let bedrooms: number | null = null;
  if (bedroomMatch) {
    bedrooms = parseInt(bedroomMatch[1]);
    if (isNaN(bedrooms) || bedrooms > 20) bedrooms = null;
  }

  // Extract bathrooms (wc / banheiros / bathrooms)
  const bathroomMatch =
    html.match(/(?:wc|banheiros?|bathrooms?|casas?\s+de\s+banho)["'<>:\s]*(\d)/i);
  let bathrooms: number | null = null;
  if (bathroomMatch) {
    bathrooms = parseInt(bathroomMatch[1]);
    if (isNaN(bathrooms) || bathrooms > 20) bathrooms = null;
  }

  // Extract area (m² / sqm)
  const areaMatch =
    html.match(/(\d[\d.]*)\s*m²/i) ||
    html.match(/(\d[\d.]*)\s*sqm/i);
  let areaSqm: number | null = null;
  if (areaMatch) {
    areaSqm = parseFloat(areaMatch[1].replace(/\./g, ""));
    if (isNaN(areaSqm) || areaSqm > 10000) areaSqm = null;
  }

  // Extract property type from T1-T6 pattern or keywords
  let propertyType: string | null = null;
  const tMatch = html.match(/\b(T[1-6])\b/i);
  if (tMatch) {
    const t = tMatch[1].toUpperCase();
    const num = parseInt(t[1]);
    if (num === 1) propertyType = "T1 Studio";
    else if (num <= 3) propertyType = `${t} Apartment`;
    else propertyType = `${t} House`;
  } else {
    if (html.match(/villa|mansion/i)) propertyType = "Villa";
    else if (html.match(/penthouse|cobertura/i)) propertyType = "Penthouse";
    else if (html.match(/terreno|land/i)) propertyType = "Land";
    else if (html.match(/comercial|loja|escrit[oó]rio/i)) propertyType = "Commercial";
  }

  // Extract image
  const imageMatch =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
  const imageUrl = imageMatch ? imageMatch[1] : null;

  // Extract address
  const addressMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"',]+,[^"']+)["']/i) ||
    html.match(/(?:morada|address|endere[cç]o)["'<>:\s]*([^<,"']{5,80})/i);
  const address = addressMatch ? decodeEntities(addressMatch[1].trim()) : null;

  // Extract agency name
  const agencyMatch =
    html.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/(?:ag[eê]ncia|agency|imobili[aá]ria)["'<>:\s]*([^<,"']{2,50})/i);
  const agencyName = agencyMatch ? decodeEntities(agencyMatch[1].trim()) : null;

  // Extract phone
  const phoneMatch = html.match(/(\+351\s?[\d\s]{6,12})/);
  const agencyPhone = phoneMatch ? phoneMatch[1].trim() : null;

  // Check availability keywords
  let availabilityText: string | null = null;
  if (html.match(/vendido|sold/i)) availabilityText = "sold";
  else if (html.match(/reservado|under\s+contract/i)) availabilityText = "under_contract";
  else if (html.match(/dispon[ií]vel|available/i)) availabilityText = "available";

  return {
    title,
    price,
    location,
    address,
    property_type: propertyType,
    bedrooms,
    bathrooms,
    area_sqm: areaSqm,
    image_url: imageUrl,
    agency_name: agencyName,
    agency_phone: agencyPhone,
    source_name: sourceName,
    source_url: sourceUrl,
    raw_html: html.substring(0, 500),
    availability_text: availabilityText,
  };
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}
