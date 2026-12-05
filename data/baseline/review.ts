export function review(app: Record<string, string | number | boolean>): { decision: "approved" | "corrections_needed"; citations: string[] } {
  const citations: string[] = [];
  const flag = (key: string): boolean => app[key] === true;
  const num = (key: string): number => typeof app[key] === "number" ? app[key] as number : 0;
  const add = (condition: boolean, citation: string): void => {
    if (condition && !citations.includes(citation)) citations.push(citation);
  };
  const result = (): { decision: "approved" | "corrections_needed"; citations: string[] } => ({
    decision: citations.length === 0 ? "approved" : "corrections_needed",
    citations
  });
  const category = app.useCategory;

  // These exempt uses are governed by separate provisions not supplied here.
  if (category === "family_day_care" || category === "short_term_rental") return result();

  // Microenterprise home kitchens are exempt from the ordinary home occupation standards.
  if (category === "microenterprise_home_kitchen") {
    add(!flag("hasCountyHealthPermit"), "§23.22.170(C)(3)(a)");
    add(flag("exteriorSigns"), "§23.22.170(C)(3)(b)");
    add(flag("nuisancePerceptibleAtLotLine"), "§23.22.170(C)(3)(c)");
    return result();
  }

  const cottage = category === "cottage_food";
  add(!flag("hasBusinessLicense"), "§23.22.170(D)");
  add(flag("otherExteriorIndication") || flag("exteriorSigns"), "§23.22.170(E)(1)");
  add(
    (flag("activitiesOutsideUnit") && !flag("outsideActivityIsCraftOrLimitedStorage")) || flag("storageReducesParking"),
    "§23.22.170(E)(2)"
  );
  add(num("roomsUsed") > 1 || num("floorAreaSqFt") > 100 || num("floorAreaPercentOfFloor") > 25, "§23.22.170(E)(3)");
  add(flag("exteriorStorage"), "§23.22.170(E)(4)");
  // The dedicated cottage-food employee count is not included in this count.
  add(num("nonResidentWorkers") > 0, "§23.22.170(E)(5)");
  add(flag("clientVisitsBetween10pmAnd7am"), "§23.22.170(E)(6)(a)");
  add(num("maxClientsAtOneTime") > 3, "§23.22.170(E)(6)(b)");
  add(flag("productSalesOrDisplayOnSite") && !cottage, "§23.22.170(E)(7)");
  add(flag("storesHazardousMaterials") || flag("changesFireOrOccupancyClass"), "§23.22.170(E)(8)");
  add(flag("nuisancePerceptibleAtLotLine"), "§23.22.170(E)(9)");
  add(num("largestVehicleTons") > 0.75, "§23.22.170(E)(10)");
  add(flag("trafficOrDeliveriesExceedCustomary"), "§23.22.170(E)(11)");
  add(flag("usesNonHouseholdEquipment") && !cottage, "§23.22.170(E)(12)");
  add(flag("exteriorSigns"), "§23.22.170(E)(13)");

  if (cottage) {
    add(app.cottageFoodClass !== "A" && app.cottageFoodClass !== "B", "§23.22.170(F)(1)");
    add(num("cottageFoodAnnualSalesUsd") > 50000, "§23.22.170(F)(2)");
    add(num("cottageFoodFteEmployees") > 1 || num("nonResidentWorkers") > 0, "§23.22.170(F)(3)");
    add(flag("cottageFoodEquipmentCausesHazardOrVentsToNeighbors"), "§23.22.170(F)(4)");
  }

  add(category === "vehicle_sales_or_service", "§23.22.170(G)(1)(a)");
  add(category === "eating_or_drinking_establishment", "§23.22.170(G)(1)(b)");
  add(category === "hotel_or_motel", "§23.22.170(G)(1)(c)");
  add(category === "hospital_or_clinic", "§23.22.170(G)(1)(d)");
  add(category === "personal_service", "§23.22.170(G)(1)(e)");

  if (category === "admin_for_prohibited_use") {
    add(num("maxClientsAtOneTime") > 0 || flag("clientVisitsBetween10pmAnd7am"), "§23.22.170(G)(2)(a)");
    // On-site product sales or displays are operational, not merely administrative.
    add(flag("productSalesOrDisplayOnSite"), "§23.22.170(G)(2)(b)");
  }
  return result();
}
