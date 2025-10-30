"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeatherModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const axios_1 = require("@nestjs/axios");
const cache_manager_1 = require("@nestjs/cache-manager");
const weather_record_service_1 = require("../services/weather-record.service");
const weather_provider_service_1 = require("../services/weather-provider.service");
const weather_controller_1 = require("../controllers/weather.controller");
const weather_record_mongoose_schema_1 = require("../schemas/weather-record.mongoose.schema");
const location_link_module_1 = require("./location-link.module");
let WeatherModule = class WeatherModule {
};
exports.WeatherModule = WeatherModule;
exports.WeatherModule = WeatherModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: weather_record_mongoose_schema_1.WeatherRecord.name, schema: weather_record_mongoose_schema_1.WeatherRecordSchema },
            ]),
            axios_1.HttpModule.register({
                timeout: 10000,
                maxRedirects: 3,
            }),
            cache_manager_1.CacheModule,
            location_link_module_1.LocationLinkModule,
        ],
        controllers: [weather_controller_1.WeatherController],
        providers: [weather_record_service_1.WeatherRecordService, weather_provider_service_1.WeatherProviderService],
        exports: [weather_record_service_1.WeatherRecordService, weather_provider_service_1.WeatherProviderService],
    })
], WeatherModule);
//# sourceMappingURL=weather.module.js.map