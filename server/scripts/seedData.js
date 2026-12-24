export const demoUser = {
  name: 'Demo Engineer',
  email: 'demo@cloudops.example',
  password: 'cloudops-demo',
};

export const services = [
  ['Payments API', 'Production', 'ap-south-1', 'Processes card and UPI payments'],
  ['Auth Gateway', 'Production', 'ap-south-1', 'Issues and checks access tokens'],
  ['Notification Worker', 'Production', 'ap-southeast-1', 'Sends email, SMS and push messages'],
  ['Product Catalog', 'Production', 'eu-west-1', 'Serves product details and stock levels'],
  ['Search Indexer', 'Staging', 'eu-west-1', 'Keeps the search index up to date'],
  ['Payments API', 'Staging', 'ap-south-1', 'Pre-release payments environment'],
  ['Reporting Pipeline', 'Staging', 'us-east-1', 'Builds nightly business reports'],
  ['Feature Sandbox', 'Development', 'us-east-1', 'Shared space for trying out changes'],
].map(([name, environment, region, description]) => ({ name, environment, region, description }));

export const monitoredServices = ({ apiUrl, webUrl }) => [
  {
    name: 'CloudOps API',
    environment: 'Development',
    region: 'local',
    description: 'This application, watched by its own monitor',
    monitorUrl: apiUrl,
    checkIntervalSeconds: 30,
  },
  {
    name: 'CloudOps Web',
    environment: 'Development',
    region: 'local',
    description: 'The web app you are using now',
    monitorUrl: webUrl,
    checkIntervalSeconds: 30,
  },
];

export const incidents = [
  [0, 'Card payments timing out', 'High', 0.2, null, 'About 8% of card payments exceed the 10 second limit since this morning.'],
  [6, 'Nightly report job crashes', 'Critical', 1.1, null, 'The job runs out of memory while joining order data.'],
  [2, 'Duplicate order emails', 'Low', 1.6, null, 'A few customers received the same confirmation twice.'],
  [1, 'Login latency above target', 'Medium', 3.2, 2.9, 'p95 latency rose to 1.8 seconds after a cache restart.'],
  [3, 'Stock levels out of date', 'Medium', 4.5, 3.8, 'The stock feed stopped for two hours.'],
  [0, 'Refund webhook failures', 'High', 5.3, 5.0, 'The provider changed its signature header.'],
  [4, 'Search index lagging', 'Low', 6.1, 4.2, 'New products took 40 minutes to appear.'],
  [1, 'Expired signing certificate', 'Critical', 7.4, 7.3, 'All token checks failed until the certificate was replaced.'],
  [2, 'SMS provider outage', 'High', 8.2, 7.6, 'The upstream provider reported a regional outage.'],
  [5, 'Staging database disk full', 'Medium', 9.7, 9.1, 'Old test data filled the volume.'],
  [3, 'Slow product pages', 'Medium', 11.0, 10.2, 'A missing index made category queries slow.'],
  [0, 'Elevated error rate on checkout', 'High', 12.4, 12.2, 'A bad configuration value was deployed.'],
  [7, 'Sandbox unreachable', 'Low', 16.3, 15.8, 'The instance was stopped by a cost saving rule.'],
  [1, 'Password reset emails missing', 'Medium', 21.5, 20.9, 'Messages were stuck in the outgoing queue.'],
];

export const deployments = [
  [0, '2.8.1', 'In Progress', 0.05, 'Raises the card provider timeout'],
  [4, '1.12.0', 'Successful', 0.4, 'Faster incremental indexing'],
  [6, '0.9.4', 'Failed', 1.2, 'Memory limit exceeded during start-up'],
  [3, '3.4.2', 'Successful', 1.8, 'Caches category listings'],
  [1, '4.1.0', 'Successful', 2.9, 'Warms the cache before taking traffic'],
  [5, '2.8.1-rc.1', 'Successful', 3.1, 'Release candidate'],
  [2, '1.7.3', 'Successful', 4.2, 'Retries failed SMS messages'],
  [0, '2.8.0', 'Successful', 5.0, 'Supports the new webhook signature'],
  [0, '2.7.9', 'Failed', 5.2, 'Signature check rejected valid requests'],
  [7, '0.3.0', 'Successful', 6.3, 'New feature flags'],
  [1, '4.0.6', 'Successful', 7.3, 'Replaces the signing certificate'],
  [4, '1.11.2', 'Successful', 8.6, 'Dependency updates'],
  [3, '3.4.1', 'Successful', 10.2, 'Adds the missing category index'],
  [3, '3.4.0', 'Failed', 11.1, 'Database migration timed out'],
  [0, '2.7.8', 'Successful', 12.2, 'Reverts the checkout configuration'],
  [0, '2.7.7', 'Successful', 12.5, 'Checkout configuration changes'],
  [2, '1.7.2', 'Successful', 15.4, 'Updates email templates'],
  [6, '0.9.3', 'Successful', 18.7, 'Adds a weekly summary'],
  [1, '4.0.5', 'Successful', 22.8, 'Dependency updates'],
];
