async function main() {
  try {
    const res = await fetch("https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets?limit=100");
    const json = await res.json();
    const datasets = json.results.map(d => ({ id: d.dataset_id, title: d.metas.default.title }));
    // Filter for titles containing "ligne" or "parcours" or "route" or "gtfs" or "arret"
    const filtered = datasets.filter(d => 
      d.title.toLowerCase().includes("ligne") || 
      d.title.toLowerCase().includes("parcours") || 
      d.title.toLowerCase().includes("route") || 
      d.title.toLowerCase().includes("gtfs") || 
      d.title.toLowerCase().includes("arret")
    );
    console.log("Filtered datasets:", JSON.stringify(filtered, null, 2));
  } catch (e) {
    console.error(e);
  }
}
main();
