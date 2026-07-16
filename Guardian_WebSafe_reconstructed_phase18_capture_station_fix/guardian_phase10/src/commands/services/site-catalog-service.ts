import type { GuardianHttpClient } from '../../background/services/http-client.js';
import type { SiteDefinition } from '../command-types.js';
import type { InjectionRepository } from './injection-repository.js';

const SITES_QUERY = `
query {
  sites(first: 1000) {
    nodes {
      id officeId name
      urls { id url }
      widget { isEnabled logoMediaId title primaryColor secondaryColor welcomeMessage }
      injections {
        id siteId name routePattern userId created updated
        actions {
          id templateContentId name isStatic selector selectorCondition frameSelector
          insertBefore templateHtml position injectionId
          parameters { id key value valueType format created updated injectionActionId }
          subActions {
            id templateContentId name isStatic selector selectorCondition frameSelector
            insertBefore templateHtml position parentActionId
            parameters { id key value valueType format created updated injectionActionId }
          }
        }
      }
    }
  }
}`;

interface SitesQueryResult { sites?: { nodes?: SiteDefinition[] } }

export class SiteCatalogService {
  constructor(
    private readonly httpClient: GuardianHttpClient,
    private readonly repository: InjectionRepository,
  ) {}

  async refresh(): Promise<SiteDefinition[]> {
    const result = await this.httpClient.graphql<SitesQueryResult>(SITES_QUERY);
    const sites = result.sites?.nodes ?? [];
    if (sites.length) await this.repository.replaceSites(sites);
    return sites;
  }
}
