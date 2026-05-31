async function main() {
  try {
    const res = await fetch("https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/traces-des-lignes-regulieres-de-bus-en-ile-de-france/records?limit=5");
    const json = await res.json();
    console.log(JSON.stringify(json, null, 2));
  } catch (e) {
    console.error(e);
  }
}
main();
