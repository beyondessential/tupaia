import { PERIOD_TYPES, periodToType } from '@tupaia/tsutils';
import { convertToPeriod } from '@tupaia/utils';
import { getPreferredPeriod, getContinuousPeriodsForAnalytics } from './utils';

/**
 * Cache of analytics per dataElement, organisationUnit and period
 * Used for effective aggregation of final values
 */
class FinalValueCache {
  constructor(analytics, aggregationPeriod, preferredPeriodType) {
    this.generateCache(analytics, aggregationPeriod, preferredPeriodType);
  }

  generateCache = (analytics, aggregationPeriod, preferredPeriodType) => {
    const periodTypes = [];
    const cache = new Map();

    for (const responseElement of analytics) {
      const {
        dataElement: dataElementId,
        organisationUnit,
        period: elementPeriod,
      } = responseElement;

      const dataElementCache = cache.getOrInsertComputed(dataElementId, () => new Map());
      const organisationUnitCache = dataElementCache.getOrInsertComputed(
        organisationUnit,
        () => new Map(),
      );

      const period = convertToPeriod(elementPeriod, aggregationPeriod);

      const currentValue = organisationUnitCache.get(period);
      const preferredPeriod = getPreferredPeriod(
        responseElement.period,
        currentValue?.period || undefined,
        preferredPeriodType,
      );

      if (preferredPeriod !== responseElement.period) {
        // Existing value is preferred over the current one, skip
        continue;
      }
      organisationUnitCache.set(period, responseElement);

      const currentPeriodType = periodToType(responseElement.period);
      if (!periodTypes.includes(currentPeriodType)) {
        periodTypes.push(currentPeriodType);
      }
    }

    this.cache = cache;

    // Convert all the periods to a uniform aggregation period type
    // eg: FINAL_EACH_MONTH will convert all periods to monthly periods
    this.convertCachePeriods(aggregationPeriod);
  };

  convertCachePeriods = periodType => {
    this.iterateOrganisationUnitCache(organisationUnitCache => {
      for (const [period, value] of organisationUnitCache) {
        organisationUnitCache.set(period, {
          ...value,
          period: convertToPeriod(value.period, periodType),
        });
      }
    });
  };

  /**
   * Iterates over all values and keys of the cache
   *
   * @param {Function} callback A callback which receives the following arguments:
   *  * value: The currently iterated value
   *  * keys: An object with { dataElement, organisationUnit, period } shape
   *    which corresponds to the keys of the currently iterated value
   */
  iterate(callback) {
    for (const [dataElement, dataElementCache] of this.cache) {
      for (const [organisationUnit, organisationUnitCache] of dataElementCache) {
        for (const [period, value] of organisationUnitCache) {
          callback(value, { dataElement, organisationUnit, period });
        }
      }
    }
  }

  /**
   * @param {(organisationUnitCache: Map<string, any>) => void} callback Receives each
   * period → analytic Map
   */
  iterateOrganisationUnitCache(callback) {
    for (const dataElementCache of this.cache.values()) {
      for (const organisationUnitCache of dataElementCache.values()) {
        callback(organisationUnitCache);
      }
    }
  }
}

class FinalValueAggregator {
  /**
   * @param {FinalValueCache} cache
   */
  constructor(cache) {
    this.cache = cache;
  }

  getFilledValues(aggregationPeriod, fillEmptyPeriodsWith) {
    const fillingPreviousValues = fillEmptyPeriodsWith === 'previous';

    const values = [];
    this.cache.iterateOrganisationUnitCache(organisationUnitCache => {
      const analyticsPerOrgUnit = [...organisationUnitCache.values()];
      const periods = getContinuousPeriodsForAnalytics(
        analyticsPerOrgUnit,
        aggregationPeriod,
        fillingPreviousValues, // To get a continuous period till now, we need to set true for this option config (continueTilCurrentPeriod). This can be a new option config in the future.
      );
      let mostRecentValue = fillingPreviousValues ? undefined : analyticsPerOrgUnit[0];

      for (const period of periods) {
        const valueForPeriod = organisationUnitCache.get(period);

        if (valueForPeriod !== undefined) {
          mostRecentValue = valueForPeriod;
        }
        if (mostRecentValue !== undefined) {
          const valueForOneOrgUnit = {
            ...mostRecentValue,
            period,
          };
          if (!fillingPreviousValues && !valueForPeriod) {
            valueForOneOrgUnit.value = fillEmptyPeriodsWith;
          }
          values.push(valueForOneOrgUnit);
        }
      }
    });

    return values;
  }

  getDistinctValues() {
    const values = [];
    this.cache.iterate(value => values.push(value));

    return values;
  }
}

export const getFinalValuePerPeriod = (analytics, aggregationConfig, aggregationPeriod) => {
  const defaultOptions = {
    preferredPeriodType: PERIOD_TYPES.YEAR,
  };
  const options = { ...defaultOptions, ...aggregationConfig };
  const cache = new FinalValueCache(analytics, aggregationPeriod, options.preferredPeriodType);
  const valueAggregator = new FinalValueAggregator(cache);

  return options.hasOwnProperty('fillEmptyPeriodsWith')
    ? valueAggregator.getFilledValues(aggregationPeriod, options.fillEmptyPeriodsWith)
    : valueAggregator.getDistinctValues();
};
