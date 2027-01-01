'use strict';
const Homey = require('homey');
module.exports = class RostApp extends Homey.App {
  async onInit() {
    this.homey.flow.getActionCard('input').registerRunListener(({device, source}) => device.selectInput(source));
    this.homey.flow.getActionCard('refresh').registerRunListener(({device}) => device.refresh());
  }
};
