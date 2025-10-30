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
exports.LocationLinkSchema = exports.LocationLink = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
let LocationLink = class LocationLink extends mongoose_2.Document {
    fieldId;
    fieldName;
    tenantId;
    latitude;
    longitude;
    elevation;
    timezone;
    country;
    region;
    city;
    metadata;
    isActive;
    lastWeatherUpdate;
    createdAt;
    updatedAt;
};
exports.LocationLink = LocationLink;
__decorate([
    (0, mongoose_1.Prop)({ required: true, index: true }),
    __metadata("design:type", String)
], LocationLink.prototype, "fieldId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], LocationLink.prototype, "fieldName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, index: true }),
    __metadata("design:type", String)
], LocationLink.prototype, "tenantId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], LocationLink.prototype, "latitude", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], LocationLink.prototype, "longitude", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], LocationLink.prototype, "elevation", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], LocationLink.prototype, "timezone", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], LocationLink.prototype, "country", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], LocationLink.prototype, "region", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], LocationLink.prototype, "city", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Object, default: {} }),
    __metadata("design:type", Object)
], LocationLink.prototype, "metadata", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: true }),
    __metadata("design:type", Boolean)
], LocationLink.prototype, "isActive", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], LocationLink.prototype, "lastWeatherUpdate", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], LocationLink.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], LocationLink.prototype, "updatedAt", void 0);
exports.LocationLink = LocationLink = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], LocationLink);
exports.LocationLinkSchema = mongoose_1.SchemaFactory.createForClass(LocationLink);
// Add indexes
exports.LocationLinkSchema.index({ fieldId: 1, tenantId: 1 }, { unique: true });
exports.LocationLinkSchema.index({ latitude: 1, longitude: 1 });
exports.LocationLinkSchema.index({ tenantId: 1, isActive: 1 });
exports.LocationLinkSchema.index({ createdAt: 1 });
//# sourceMappingURL=location-link.mongoose.schema.js.map