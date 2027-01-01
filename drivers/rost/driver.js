'use strict';
const {discover} = require('../../lib/discovery');
const Homey = require('homey');
const {Rost, validate} = require('../../lib/rost');
module.exports = class RostDriver extends Homey.Driver {
  async onPair(session) {
    let device;
    const paired = host => this.getDevices().some(d => d.getSetting('host') === host);
    session.setHandler('discover', async () => {
      const results = await discover(this.homey);
      return results.map(({host}) => ({host,paired:paired(host)}));
    });
    session.setHandler('address', async value => {
      device = undefined;
      const host = String(value).trim();
      const settings = {host, limit:60, interval:10};
      validate(settings);
      if (paired(host))
        throw new Error('Already paired / Allerede lagt til');
      // Check the amplifier without changing power, volume or source.
      const client = new Rost(() => settings);
      await client.run(ask => ask('p'));
      device = {name:'Hegel Röst',data:{id:'rost-'+host},settings};
      return true;
    });
    session.setHandler('list_devices', async () => device ? [device] : []);
  }
};
