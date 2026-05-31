async function main() {
  const res = await fetch('https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/referentiel-des-lignes/records?where=id_line%3D%22C01133%22');
  const json = await res.json();
  console.log("Raw 104 record from API:", JSON.stringify(json, null, 2));
}
main();
