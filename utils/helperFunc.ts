import { getPreciseDistance } from 'geolib'
const calculateDistane = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const start = { latitude: lat1, longitude: lon1 };
    const end = { latitude: lat2, longitude: lon2 };
    const distance = getPreciseDistance(start, end);
    console.log(distance / 1000)
    return distance / 1000;
}

export { calculateDistane }
