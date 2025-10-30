"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeatherRecordSchema = exports.WeatherRecord = exports.WeatherAlert = exports.Precipitation = exports.Wind = exports.Temperature = exports.WeatherCondition = exports.WeatherProvider = exports.WeatherDataType = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
var WeatherDataType;
(function (WeatherDataType) {
    WeatherDataType["CURRENT"] = "current";
    WeatherDataType["FORECAST"] = "forecast";
    WeatherDataType["HISTORICAL"] = "historical";
    WeatherDataType["ALERTS"] = "alerts";
})(WeatherDataType || (exports.WeatherDataType = WeatherDataType = {}));
var WeatherProvider;
(function (WeatherProvider) {
    WeatherProvider["OPENWEATHERMAP"] = "openweathermap";
    WeatherProvider["WEATHERAPI"] = "weatherapi";
    WeatherProvider["ACCUWEATHER"] = "accuweather";
    WeatherProvider["MOCK"] = "mock";
})(WeatherProvider || (exports.WeatherProvider = WeatherProvider = {}));
let WeatherCondition = class WeatherCondition {
    main;
    description;
    icon;
};
exports.WeatherCondition = WeatherCondition;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], WeatherCondition.prototype, "main", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], WeatherCondition.prototype, "description", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], WeatherCondition.prototype, "icon", void 0);
exports.WeatherCondition = WeatherCondition = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], WeatherCondition);
let Temperature = class Temperature {
    current;
    feelsLike;
    min;
    max;
    unit;
};
exports.Temperature = Temperature;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], Temperature.prototype, "current", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Temperature.prototype, "feelsLike", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Temperature.prototype, "min", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Temperature.prototype, "max", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Temperature.prototype, "unit", void 0);
exports.Temperature = Temperature = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], Temperature);
let Wind = class Wind {
    speed;
    direction;
    gust;
    unit;
};
exports.Wind = Wind;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], Wind.prototype, "speed", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Wind.prototype, "direction", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Wind.prototype, "gust", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Wind.prototype, "unit", void 0);
exports.Wind = Wind = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], Wind);
let Precipitation = class Precipitation {
    rain1h;
    rain3h;
    snow1h;
    snow3h;
    probability;
};
exports.Precipitation = Precipitation;
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Precipitation.prototype, "rain1h", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Precipitation.prototype, "rain3h", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Precipitation.prototype, "snow1h", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Precipitation.prototype, "snow3h", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], Precipitation.prototype, "probability", void 0);
exports.Precipitation = Precipitation = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], Precipitation);
let WeatherAlert = class WeatherAlert {
    event;
    description;
    severity;
    start;
    end;
    areas;
    tags;
};
exports.WeatherAlert = WeatherAlert;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], WeatherAlert.prototype, "event", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], WeatherAlert.prototype, "description", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], WeatherAlert.prototype, "severity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], WeatherAlert.prototype, "start", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], WeatherAlert.prototype, "end", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Array)
], WeatherAlert.prototype, "areas", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Array)
], WeatherAlert.prototype, "tags", void 0);
exports.WeatherAlert = WeatherAlert = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], WeatherAlert);
let WeatherRecord = class WeatherRecord extends mongoose_2.Document {
    locationId;
    latitude;
    longitude;
    dataType;
    provider;
    timestamp;
    fetchedAt;
    temperature;
    humidity;
    pressure;
    visibility;
    uvIndex;
    cloudCover;
    condition;
    wind;
    precipitation;
    alerts;
    sunrise;
    sunset;
    moonPhase;
    rawData;
    metadata;
    expiresAt;
    createdAt;
    updatedAt;
};
exports.WeatherRecord = WeatherRecord;
__decorate([
    (0, mongoose_1.Prop)({ required: true, index: true }),
    __metadata("design:type", String)
], WeatherRecord.prototype, "locationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "latitude", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "longitude", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, enum: WeatherDataType, index: true }),
    __metadata("design:type", String)
], WeatherRecord.prototype, "dataType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, enum: WeatherProvider }),
    __metadata("design:type", String)
], WeatherRecord.prototype, "provider", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, index: true }),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "timestamp", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "fetchedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Temperature }),
    __metadata("design:type", Temperature)
], WeatherRecord.prototype, "temperature", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "humidity", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "pressure", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "visibility", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "uvIndex", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], WeatherRecord.prototype, "cloudCover", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: WeatherCondition }),
    __metadata("design:type", WeatherCondition)
], WeatherRecord.prototype, "condition", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Wind }),
    __metadata("design:type", Wind)
], WeatherRecord.prototype, "wind", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Precipitation }),
    __metadata("design:type", Precipitation)
], WeatherRecord.prototype, "precipitation", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [WeatherAlert] }),
    __metadata("design:type", Array)
], WeatherRecord.prototype, "alerts", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "sunrise", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "sunset", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], WeatherRecord.prototype, "moonPhase", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Object, default: {} }),
    __metadata("design:type", Object)
], WeatherRecord.prototype, "rawData", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Object, default: {} }),
    __metadata("design:type", Object)
], WeatherRecord.prototype, "metadata", void 0);
__decorate([
    (0, mongoose_1.Prop)({ index: true }),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "expiresAt", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], WeatherRecord.prototype, "updatedAt", void 0);
exports.WeatherRecord = WeatherRecord = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], WeatherRecord);
exports.WeatherRecordSchema = mongoose_1.SchemaFactory.createForClass(WeatherRecord);
// Add indexes
exports.WeatherRecordSchema.index({ locationId: 1, dataType: 1, timestamp: 1 });
exports.WeatherRecordSchema.index({ latitude: 1, longitude: 1 });
exports.WeatherRecordSchema.index({ dataType: 1, timestamp: 1 });
exports.WeatherRecordSchema.index({ provider: 1, fetchedAt: 1 });
exports.WeatherRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
//# sourceMappingURL=weather-record.mongoose.schema.js.map