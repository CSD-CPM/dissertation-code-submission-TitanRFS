"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LocationLinkModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const cache_manager_1 = require("@nestjs/cache-manager");
const location_link_service_1 = require("../services/location-link.service");
const location_link_controller_1 = require("../controllers/location-link.controller");
const location_link_mongoose_schema_1 = require("../schemas/location-link.mongoose.schema");
let LocationLinkModule = class LocationLinkModule {
};
exports.LocationLinkModule = LocationLinkModule;
exports.LocationLinkModule = LocationLinkModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: location_link_mongoose_schema_1.LocationLink.name, schema: location_link_mongoose_schema_1.LocationLinkSchema },
            ]),
            cache_manager_1.CacheModule,
        ],
        controllers: [location_link_controller_1.LocationLinkController],
        providers: [location_link_service_1.LocationLinkService],
        exports: [location_link_service_1.LocationLinkService],
    })
], LocationLinkModule);
//# sourceMappingURL=location-link.module.js.map