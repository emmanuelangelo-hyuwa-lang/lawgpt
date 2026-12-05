export function review(app: Record<string, string | number | boolean>): { decision: "approved" | "corrections_needed"; citations: string[] } {
  const citations: string[] = [];
  const v = (k: string) => app[k];
  const isTrue = (k: string) => v(k) === true;
  const num = (k: string): number => typeof v(k) === 'number' ? (v(k) as number) : NaN;
  const str = (k: string): string => typeof v(k) === 'string' ? (v(k) as string) : '';

  const category = str('useCategory');

  // Applicability / exemptions
  const isFamilyDayCare = category === 'family_day_care';
  const isShortTermRental = category === 'short_term_rental';
  const isMicroKitchen = category === 'microenterprise_home_kitchen';
  const isCottageFood = category === 'cottage_food';
  const isProhibited = category === 'vehicle_sales_or_service' || category === 'eating_or_drinking_establishment' || category === 'hotel_or_motel' || category === 'hospital_or_clinic' || category === 'personal_service';
  const isAdminForProhibited = category === 'admin_for_prohibited_use';

  if (isFamilyDayCare) citations.push('§23.22.170(C)(1)');
  if (isShortTermRental) citations.push('§23.22.170(C)(2)');
  if (isProhibited) {
    const map: Record<string, string> = {
      vehicle_sales_or_service: '§23.22.170(G)(1)(a)',
      eating_or_drinking_establishment: '§23.22.170(G)(1)(b)',
      hotel_or_motel: '§23.22.170(G)(1)(c)',
      hospital_or_clinic: '§23.22.170(G)(1)(d)',
      personal_service: '§23.22.170(G)(1)(e)'
    };
    citations.push(map[category]);
  }

  // General / non-exempt standards
  if (!isFamilyDayCare && !isShortTermRental) {
    if (!isMicroKitchen) {
      if (v('hasBusinessLicense') === false) citations.push('§23.22.170(D)');
      if (v('otherExteriorIndication') === true) citations.push('§23.22.170(E)(1)');
      if (v('activitiesOutsideUnit') === true && v('outsideActivityIsCraftOrLimitedStorage') === false) citations.push('§23.22.170(E)(2)');
      if (num('roomsUsed') > 1) citations.push('§23.22.170(E)(3)');
      if (!Number.isNaN(num('floorAreaSqFt')) && num('floorAreaSqFt') > 100) citations.push('§23.22.170(E)(3)');
      if (!Number.isNaN(num('floorAreaPercentOfFloor')) && num('floorAreaPercentOfFloor') > 25) citations.push('§23.22.170(E)(3)');
      if (v('exteriorStorage') === true) citations.push('§23.22.170(E)(4)');
      if (!Number.isNaN(num('nonResidentWorkers')) && num('nonResidentWorkers') > 0) citations.push('§23.22.170(E)(5)');
      if (v('clientVisitsBetween10pmAnd7am') === true) citations.push('§23.22.170(E)(6)(a)');
      if (!Number.isNaN(num('maxClientsAtOneTime')) && num('maxClientsAtOneTime') > 3) citations.push('§23.22.170(E)(6)(b)');
      if (v('productSalesOrDisplayOnSite') === true) citations.push('§23.22.170(E)(7)');
      if (v('changesFireOrOccupancyClass') === true || v('storesHazardousMaterials') === true) citations.push('§23.22.170(E)(8)');
      if (v('nuisancePerceptibleAtLotLine') === true) citations.push('§23.22.170(E)(9)');
      if (!Number.isNaN(num('largestVehicleTons')) && num('largestVehicleTons') > 0.75) citations.push('§23.22.170(E)(10)');
      if (v('trafficOrDeliveriesExceedCustomary') === true) citations.push('§23.22.170(E)(11)');
      if (v('usesNonHouseholdEquipment') === true) citations.push('§23.22.170(E)(12)');
      if (v('exteriorSigns') === true) citations.push('§23.22.170(E)(13)');
    }

    if (isMicroKitchen) {
      if (v('hasCountyHealthPermit') === false) citations.push('§23.22.170(C)(3)(a)');
      if (v('exteriorSigns') === true) citations.push('§23.22.170(C)(3)(b)');
      if (v('nuisancePerceptibleAtLotLine') === true) citations.push('§23.22.170(C)(3)(c)');
      if (v('hasBusinessLicense') === false) citations.push('§23.22.170(D)');
      if (v('otherExteriorIndication') === true) citations.push('§23.22.170(E)(1)');
      if (v('activitiesOutsideUnit') === true && v('outsideActivityIsCraftOrLimitedStorage') === false) citations.push('§23.22.170(E)(2)');
      if (num('roomsUsed') > 1) citations.push('§23.22.170(E)(3)');
      if (!Number.isNaN(num('floorAreaSqFt')) && num('floorAreaSqFt') > 100) citations.push('§23.22.170(E)(3)');
      if (!Number.isNaN(num('floorAreaPercentOfFloor')) && num('floorAreaPercentOfFloor') > 25) citations.push('§23.22.170(E)(3)');
      if (v('exteriorStorage') === true) citations.push('§23.22.170(E)(4)');
      if (!Number.isNaN(num('nonResidentWorkers')) && num('nonResidentWorkers') > 0) citations.push('§23.22.170(E)(5)');
      if (v('clientVisitsBetween10pmAnd7am') === true) citations.push('§23.22.170(E)(6)(a)');
      if (!Number.isNaN(num('maxClientsAtOneTime')) && num('maxClientsAtOneTime') > 3) citations.push('§23.22.170(E)(6)(b)');
      if (v('productSalesOrDisplayOnSite') === true) citations.push('§23.22.170(E)(7)');
      if (v('changesFireOrOccupancyClass') === true || v('storesHazardousMaterials') === true) citations.push('§23.22.170(E)(8)');
      if (v('usesNonHouseholdEquipment') === true) citations.push('§23.22.170(E)(12)');
      if (!Number.isNaN(num('largestVehicleTons')) && num('largestVehicleTons') > 0.75) citations.push('§23.22.170(E)(10)');
      if (v('trafficOrDeliveriesExceedCustomary') === true) citations.push('§23.22.170(E)(11)');
    }

    if (isCottageFood) {
      if (str('cottageFoodClass') !== 'A' && str('cottageFoodClass') !== 'B') citations.push('§23.22.170(F)(1)');
      if (!Number.isNaN(num('cottageFoodAnnualSalesUsd')) && num('cottageFoodAnnualSalesUsd') > 50000) citations.push('§23.22.170(F)(2)');
      if (!Number.isNaN(num('cottageFoodFteEmployees')) && num('cottageFoodFteEmployees') > 1) citations.push('§23.22.170(F)(3)');
      if (v('cottageFoodEquipmentCausesHazardOrVentsToNeighbors') === true) citations.push('§23.22.170(F)(4)');
      if (v('hasBusinessLicense') === false) citations.push('§23.22.170(D)');
      if (v('otherExteriorIndication') === true) citations.push('§23.22.170(E)(1)');
      if (v('activitiesOutsideUnit') === true && v('outsideActivityIsCraftOrLimitedStorage') === false) citations.push('§23.22.170(E)(2)');
      if (num('roomsUsed') > 1) citations.push('§23.22.170(E)(3)');
      if (!Number.isNaN(num('floorAreaSqFt')) && num('floorAreaSqFt') > 100) citations.push('§23.22.170(E)(3)');
      if (!Number.isNaN(num('floorAreaPercentOfFloor')) && num('floorAreaPercentOfFloor') > 25) citations.push('§23.22.170(E)(3)');
      if (v('exteriorStorage') === true) citations.push('§23.22.170(E)(4)');
      if (!Number.isNaN(num('nonResidentWorkers')) && num('nonResidentWorkers') > 0) citations.push('§23.22.170(E)(5)');
      if (v('clientVisitsBetween10pmAnd7am') === true) citations.push('§23.22.170(E)(6)(a)');
      if (!Number.isNaN(num('maxClientsAtOneTime')) && num('maxClientsAtOneTime') > 3) citations.push('§23.22.170(E)(6)(b)');
      if (v('productSalesOrDisplayOnSite') === true) citations.push('§23.22.170(E)(7)');
      if (v('changesFireOrOccupancyClass') === true || v('storesHazardousMaterials') === true) citations.push('§23.22.170(E)(8)');
      if (v('nuisancePerceptibleAtLotLine') === true) citations.push('§23.22.170(E)(9)');
      if (!Number.isNaN(num('largestVehicleTons')) && num('largestVehicleTons') > 0.75) citations.push('§23.22.170(E)(10)');
      if (v('trafficOrDeliveriesExceedCustomary') === true) citations.push('§23.22.170(E)(11)');
      if (v('usesNonHouseholdEquipment') === true) citations.push('§23.22.170(E)(12)');
      if (v('exteriorSigns') === true) citations.push('§23.22.170(E)(13)');
    }

    if (!isMicroKitchen && !isCottageFood) {
      if (v('hasBusinessLicense') === false) citations.push('§23.22.170(D)');
    }

    if (isAdminForProhibited) {
      if (v('clientVisitsBetween10pmAnd7am') === true || (!Number.isNaN(num('maxClientsAtOneTime')) && num('maxClientsAtOneTime') > 0)) citations.push('§23.22.170(G)(2)(a)');
      if (v('productSalesOrDisplayOnSite') === true) citations.push('§23.22.170(G)(2)(b)');
    }
  }

  const unique: string[] = [];
  for (const c of citations) if (!unique.includes(c)) unique.push(c);
  return { decision: unique.length ? 'corrections_needed' : 'approved', citations: unique };
}
