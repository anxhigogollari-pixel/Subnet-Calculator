/**
 * IPv4 Subnet Calculator - Backend Logic
 * Contains all core business logic for networking calculations
 * Can be used as a standalone module or imported into other applications
 */

class SubnetCalculator {
    /**
     * Validates if a string is a valid IPv4 address
     * @param {string} ip - The IP address to validate
     * @returns {boolean} True if valid IPv4 format
     */
    static isValidIP(ip) {
        const regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
        if (!regex.test(ip)) return false;
        return ip.split('.').every(p => {
            const num = parseInt(p);
            return num >= 0 && num <= 255;
        });
    }

    /**
     * Converts an IPv4 address to binary representation
     * @param {string} ip - IPv4 address (e.g., "192.168.1.1")
     * @returns {string} Binary representation with dots (e.g., "11000000.10101000.00000001.00000001")
     */
    static ipToBinary(ip) {
        return ip.split('.')
            .map(octet => parseInt(octet).toString(2).padStart(8, '0'))
            .join('.');
    }

    /**
     * Converts CIDR notation to subnet mask
     * @param {number} cidr - CIDR value (0-32)
     * @returns {string} Subnet mask in dotted decimal notation
     */
    static cidrToMask(cidr) {
        const mask = '1'.repeat(cidr) + '0'.repeat(32 - cidr);
        return [0, 8, 16, 24]
            .map(i => parseInt(mask.slice(i, i + 8), 2))
            .join('.');
    }

    /**
     * Converts subnet mask to CIDR notation
     * @param {string} mask - Subnet mask in dotted decimal notation
     * @returns {number} CIDR value (0-32)
     */
    static maskToCIDR(mask) {
        const binaryMask = mask.split('.')
            .map(o => parseInt(o).toString(2).padStart(8, '0'))
            .join('');
        return binaryMask.split('1').length - 1;
    }

    /**
     * Calculates the Network ID from an IP address and subnet mask
     * @param {string} ip - IPv4 address
     * @param {string} mask - Subnet mask
     * @returns {string} Network ID
     */
    static calculateNetworkID(ip, mask) {
        return ip.split('.')
            .map((p, i) => parseInt(p) & parseInt(mask.split('.')[i]))
            .join('.');
    }

    /**
     * Calculates the Broadcast address from Network ID and CIDR
     * @param {string} networkID - Network ID
     * @param {number} cidr - CIDR notation
     * @returns {string} Broadcast address
     */
    static calculateBroadcastID(networkID, cidr) {
        // Get the actual subnet mask
        const subnetMask = this.cidrToMask(cidr)
            .split('.')
            .map(Number);
        // Calculate wildcard (invert the subnet mask: 255 - octet)
        const wildcard = subnetMask.map(octet => 255 - octet);
        // Perform bitwise OR between network ID and wildcard to get broadcast
        return networkID.split('.')
            .map((p, i) => parseInt(p) | wildcard[i])
            .join('.');
    }

    /**
     * Calculates the first usable IP address in a subnet
     * @param {string} networkID - Network ID
     * @returns {string} First usable IP
     */
    static getFirstIP(networkID) {
        const parts = networkID.split('.').map(Number);
        parts[3] += 1;
        return parts.join('.');
    }

    /**
     * Calculates the last usable IP address in a subnet
     * @param {string} broadcastID - Broadcast address
     * @returns {string} Last usable IP
     */
    static getLastIP(broadcastID) {
        const parts = broadcastID.split('.').map(Number);
        parts[3] -= 1;
        return parts.join('.');
    }

    /**
     * Gets the total number of addresses in a subnet
     * @param {number} cidr - CIDR notation
     * @returns {number} Total number of addresses
     */
    static getTotalHosts(cidr) {
        return Math.pow(2, 32 - cidr);
    }

    /**
     * Gets the number of usable host addresses (excluding network and broadcast)
     * @param {number} cidr - CIDR notation
     * @returns {number} Number of usable hosts
     */
    static getUsableHosts(cidr) {
        return this.getTotalHosts(cidr) - 2;
    }

    /**
     * Gets detailed host breakdown information
     * @param {number} cidr - CIDR notation
     * @returns {Object} Object containing host breakdown information
     */
    static getHostBreakdown(cidr) {
        const totalHosts = this.getTotalHosts(cidr);
        const usableHosts = this.getUsableHosts(cidr);
        
        return {
            totalAddresses: totalHosts,
            usableHosts: usableHosts,
            networkAddress: 1,
            broadcastAddress: 1,
            percentageUsable: (usableHosts / totalHosts * 100).toFixed(2),
            formula: `2^(32-${cidr}) = ${totalHosts}`,
            breakdown: {
                total: totalHosts,
                reserved: 2, // Network + Broadcast
                available: usableHosts
            }
        };
    }

    /**
     * Gets comprehensive subnet information including host details
     * @param {string} ip - IPv4 address
     * @param {string} mask - Subnet mask
     * @returns {Object} Complete subnet information with host breakdown
     */
    static getCompleteSubnetInfo(ip, mask) {
        const subnetInfo = this.calculateSubnet(ip, mask);
        const ipInfo = this.getIPInfo(ip);
        
        return {
            ...subnetInfo,
            ipClassification: ipInfo,
            summary: {
                description: `Subnet can accommodate ${subnetInfo.usableHosts.toLocaleString()} active devices`,
                totalCapacity: subnetInfo.totalHosts,
                usableCapacity: subnetInfo.usableHosts,
                efficiencyPercentage: subnetInfo.percentageUsable
            }
        };
    }

    /**
     * Complete subnet calculation from IP and mask
     * @param {string} ip - IPv4 address
     * @param {string} mask - Subnet mask
     * @returns {Object} Object containing all subnet information
     */
    static calculateSubnet(ip, mask) {
        if (!this.isValidIP(ip) || !this.isValidIP(mask)) {
            throw new Error('Invalid IP address or subnet mask');
        }

        const cidr = this.maskToCIDR(mask);
        const networkID = this.calculateNetworkID(ip, mask);
        const broadcastID = this.calculateBroadcastID(networkID, cidr);
        const firstIP = this.getFirstIP(networkID);
        const lastIP = this.getLastIP(broadcastID);
        const totalHosts = this.getTotalHosts(cidr);
        const usableHosts = this.getUsableHosts(cidr);
        const hostBreakdown = this.getHostBreakdown(cidr);

        return {
            ip,
            mask,
            cidr,
            networkID,
            broadcastID,
            firstIP,
            lastIP,
            totalHosts,
            usableHosts,
            ipBinary: this.ipToBinary(ip),
            maskBinary: this.ipToBinary(mask),
            networkBinary: this.ipToBinary(networkID),
            hostBreakdown: hostBreakdown,
            percentageUsable: hostBreakdown.percentageUsable,
            formula: hostBreakdown.formula
        };
    }

    /**
     * Complete subnet calculation from Network ID and CIDR
     * @param {string} networkID - Network ID
     * @param {number} cidr - CIDR notation
     * @returns {Object} Object containing all subnet information
     */
    static calculateFromNetworkID(networkID, cidr) {
        if (!this.isValidIP(networkID) || cidr < 0 || cidr > 32) {
            throw new Error('Invalid Network ID or CIDR value');
        }

        const mask = this.cidrToMask(cidr);
        const broadcastID = this.calculateBroadcastID(networkID, cidr);
        const firstIP = this.getFirstIP(networkID);
        const lastIP = this.getLastIP(broadcastID);
        const totalHosts = this.getTotalHosts(cidr);
        const usableHosts = this.getUsableHosts(cidr);
        const hostBreakdown = this.getHostBreakdown(cidr);

        return {
            networkID,
            cidr,
            mask,
            broadcastID,
            firstIP,
            lastIP,
            totalHosts,
            usableHosts,
            networkBinary: this.ipToBinary(networkID),
            maskBinary: this.ipToBinary(mask),
            hostBreakdown: hostBreakdown,
            percentageUsable: hostBreakdown.percentageUsable,
            formula: hostBreakdown.formula
        };
    }

    /**
     * Subnets a network into equal-sized smaller subnets
     * @param {string} networkID - Network ID to subnet
     * @param {number} cidr - Original CIDR
     * @param {number} numSubnets - Number of subnets to create
     * @returns {Array} Array of subnet objects
     */
    static createSubnets(networkID, cidr, numSubnets) {
        if (!this.isValidIP(networkID) || cidr < 0 || cidr > 30 || numSubnets < 2) {
            throw new Error('Invalid parameters for subnetting');
        }

        // Ensure we're starting from the actual network ID
        const subnetMask = this.cidrToMask(cidr);
        const actualNetworkID = this.calculateNetworkID(networkID, subnetMask);

        const bitsNeeded = Math.ceil(Math.log2(numSubnets));
        const newCIDR = cidr + bitsNeeded;

        if (newCIDR > 30) {
            throw new Error('Too many subnets for this network');
        }

        const subnetSize = Math.pow(2, 32 - newCIDR);
        const subnets = [];
        const baseIP = actualNetworkID.split('.').map(Number);

        for (let i = 0; i < numSubnets; i++) {
            const subnetIP = [...baseIP];
            const increment = i * subnetSize;

            // Add increment to IP address
            subnetIP[3] += increment % 256;
            subnetIP[2] += Math.floor(increment / 256) % 256;
            subnetIP[1] += Math.floor(increment / 65536) % 256;
            subnetIP[0] += Math.floor(increment / 16777216);

            // Normalize octets
            for (let j = 3; j > 0; j--) {
                if (subnetIP[j] > 255) {
                    subnetIP[j - 1] += Math.floor(subnetIP[j] / 256);
                    subnetIP[j] %= 256;
                }
            }

            const subnetNetwork = subnetIP.join('.');
            const subnetBroadcast = this.calculateBroadcastID(subnetNetwork, newCIDR);
            const firstIP = this.getFirstIP(subnetNetwork);
            const lastIP = this.getLastIP(subnetBroadcast);

            subnets.push({
                subnet: i + 1,
                networkID: subnetNetwork,
                cidr: newCIDR,
                mask: this.cidrToMask(newCIDR),
                broadcastID: subnetBroadcast,
                firstIP,
                lastIP,
                usableHosts: subnetSize - 2,
                totalAddresses: subnetSize
            });
        }

        return subnets;
    }

    /**
     * VLSM (Variable Length Subnet Masking) - Creates variable-sized subnets
     * @param {string} baseNetwork - Base Network ID
     * @param {number} baseCIDR - Base CIDR
     * @param {Array} requirements - Array of {name, hosts} objects
     * @returns {Array} Array of VLSM subnet allocations
     */
    static calculateVLSM(baseNetwork, baseCIDR, requirements) {
        if (!this.isValidIP(baseNetwork) || baseCIDR < 8 || baseCIDR > 30) {
            throw new Error('Invalid base network or CIDR');
        }

        if (!Array.isArray(requirements) || requirements.length === 0) {
            throw new Error('No requirements provided');
        }

        // Sort by hosts descending (largest first)
        const sorted = [...requirements].sort((a, b) => b.hosts - a.hosts);

        let currentIP = baseNetwork.split('.').map(Number);
        const vlsmSubnets = [];

        for (const req of sorted) {
            // Calculate bits needed for required hosts (including network and broadcast)
            const bitsNeeded = Math.ceil(Math.log2(req.hosts + 2));
            const requiredCIDR = 32 - bitsNeeded;

            if (requiredCIDR < baseCIDR) {
                const subnetNetwork = currentIP.join('.');
                const subnetBroadcast = this.calculateBroadcastID(subnetNetwork, requiredCIDR);
                const subnetSize = Math.pow(2, 32 - requiredCIDR);

                const firstIP = this.getFirstIP(subnetNetwork);
                const lastIP = this.getLastIP(subnetBroadcast);

                vlsmSubnets.push({
                    name: req.name,
                    requiredHosts: req.hosts,
                    networkID: subnetNetwork,
                    cidr: requiredCIDR,
                    mask: this.cidrToMask(requiredCIDR),
                    broadcastID: subnetBroadcast,
                    firstIP,
                    lastIP,
                    usableHosts: subnetSize - 2,
                    totalAddresses: subnetSize
                });

                // Move to next available subnet
                this.incrementIP(currentIP, subnetSize);
            } else {
                throw new Error(`Cannot allocate ${req.name} - not enough address space`);
            }
        }

        return vlsmSubnets;
    }

    /**
     * Helper function to increment an IP address
     * @private
     * @param {Array} ipArray - IP address as array of numbers
     * @param {number} increment - Amount to increment by
     */
    static incrementIP(ipArray, increment) {
        ipArray[3] += increment % 256;
        ipArray[2] += Math.floor(increment / 256) % 256;
        ipArray[1] += Math.floor(increment / 65536) % 256;
        ipArray[0] += Math.floor(increment / 16777216);

        // Normalize octets
        for (let i = 3; i > 0; i--) {
            if (ipArray[i] > 255) {
                ipArray[i - 1] += Math.floor(ipArray[i] / 256);
                ipArray[i] %= 256;
            }
        }
    }

    /**
     * Compares an IP across multiple subnet masks
     * @param {string} ip - IPv4 address
     * @param {Array} cidrValues - Array of CIDR values to compare
     * @returns {Array} Array of comparison results
     */
    static compareSubnets(ip, cidrValues = [8, 16, 24, 25, 26, 27, 28, 29, 30]) {
        if (!this.isValidIP(ip)) {
            throw new Error('Invalid IP address');
        }

        const results = [];

        for (const cidr of cidrValues) {
            if (cidr < 0 || cidr > 30) continue;

            const mask = this.cidrToMask(cidr);
            const networkID = this.calculateNetworkID(ip, mask);
            const broadcastID = this.calculateBroadcastID(networkID, cidr);
            const usableHosts = this.getUsableHosts(cidr);

            results.push({
                cidr,
                mask,
                networkID,
                broadcastID,
                usableHosts,
                totalAddresses: this.getTotalHosts(cidr)
            });
        }

        return results;
    }

    /**
     * Gets information about an IP address (class, reserved, etc.)
     * @param {string} ip - IPv4 address
     * @returns {Object} Address classification information
     */
    static getIPInfo(ip) {
        if (!this.isValidIP(ip)) {
            throw new Error('Invalid IP address');
        }

        const firstOctet = parseInt(ip.split('.')[0]);
        let ipClass = '';
        let range = '';
        let isPrivate = false;
        let isReserved = false;

        // Determine IP class
        if (firstOctet < 128) {
            ipClass = 'A';
            range = '0.0.0.0 - 127.255.255.255';
        } else if (firstOctet < 192) {
            ipClass = 'B';
            range = '128.0.0.0 - 191.255.255.255';
        } else if (firstOctet < 224) {
            ipClass = 'C';
            range = '192.0.0.0 - 223.255.255.255';
        } else if (firstOctet < 240) {
            ipClass = 'D (Multicast)';
            range = '224.0.0.0 - 239.255.255.255';
        } else {
            ipClass = 'E (Reserved)';
            range = '240.0.0.0 - 255.255.255.255';
            isReserved = true;
        }

        // Check for private addresses
        if (ip.startsWith('10.') ||
            ip.startsWith('172.') && parseInt(ip.split('.')[1]) >= 16 && parseInt(ip.split('.')[1]) <= 31 ||
            ip.startsWith('192.168.')) {
            isPrivate = true;
        }

        // Check for loopback
        if (ip.startsWith('127.')) {
            isReserved = true;
        }

        return {
            ip,
            class: ipClass,
            range,
            isPrivate,
            isReserved
        };
    }

    /**
     * Exports calculation results to CSV format
     * @param {Object} data - Subnet calculation results
     * @returns {string} CSV formatted data
     */
    static exportToCSV(data) {
        const lines = [];
        lines.push('Network Information');
        lines.push('');

        for (const [key, value] of Object.entries(data)) {
            lines.push(`${key},${value}`);
        }

        return lines.join('\n');
    }

    /**
     * Exports calculation results to JSON format
     * @param {Object} data - Subnet calculation results
     * @returns {string} JSON formatted data
     */
    static exportToJSON(data) {
        return JSON.stringify(data, null, 2);
    }

    /**
     * Validates a subnet mask (checks if it's properly formed)
     * @param {string} mask - Subnet mask to validate
     * @returns {boolean} True if valid subnet mask
     */
    static isValidSubnetMask(mask) {
        if (!this.isValidIP(mask)) return false;

        const binary = mask.split('.')
            .map(o => parseInt(o).toString(2).padStart(8, '0'))
            .join('');

        // Valid subnet mask should have all 1s followed by all 0s
        const leadingOnes = binary.match(/^1+/);
        if (!leadingOnes) return false;

        const onesCount = leadingOnes[0].length;
        return binary === '1'.repeat(onesCount) + '0'.repeat(32 - onesCount);
    }

    /**
     * Calculates if two IPs are in the same subnet
     * @param {string} ip1 - First IP address
     * @param {string} ip2 - Second IP address
     * @param {string} mask - Subnet mask
     * @returns {boolean} True if both IPs are in the same subnet
     */
    static isSameSubnet(ip1, ip2, mask) {
        if (!this.isValidIP(ip1) || !this.isValidIP(ip2) || !this.isValidSubnetMask(mask)) {
            throw new Error('Invalid IP addresses or subnet mask');
        }

        const network1 = this.calculateNetworkID(ip1, mask);
        const network2 = this.calculateNetworkID(ip2, mask);

        return network1 === network2;
    }

    /**
     * Gets next available subnet
     * @param {string} currentNetwork - Current network ID
     * @param {number} cidr - CIDR notation
     * @returns {string} Next available network ID
     */
    static getNextNetwork(currentNetwork, cidr) {
        if (!this.isValidIP(currentNetwork)) {
            throw new Error('Invalid network ID');
        }

        const subnetSize = Math.pow(2, 32 - cidr);
        const ip = currentNetwork.split('.').map(Number);

        this.incrementIP(ip, subnetSize);

        return ip.join('.');
    }
}

// Standalone function exports for frontend compatibility
// These can be used directly in HTML/JavaScript without the class

function isValidIP(ip) {
    return SubnetCalculator.isValidIP(ip);
}

function ipToBinary(ip) {
    return SubnetCalculator.ipToBinary(ip);
}

function cidrToMask(cidr) {
    return SubnetCalculator.cidrToMask(cidr);
}

function maskToCIDR(mask) {
    return SubnetCalculator.maskToCIDR(mask);
}

function calculateNetworkID(ip, mask) {
    return SubnetCalculator.calculateNetworkID(ip, mask);
}

function calculateBroadcastID(networkID, cidr) {
    return SubnetCalculator.calculateBroadcastID(networkID, cidr);
}

function getFirstIP(networkID) {
    return SubnetCalculator.getFirstIP(networkID);
}

function getLastIP(broadcastID) {
    return SubnetCalculator.getLastIP(broadcastID);
}

function getTotalHosts(cidr) {
    return SubnetCalculator.getTotalHosts(cidr);
}

function getUsableHosts(cidr) {
    return SubnetCalculator.getUsableHosts(cidr);
}

function getHostBreakdown(cidr) {
    return SubnetCalculator.getHostBreakdown(cidr);
}

function calculateSubnet(ip, mask) {
    return SubnetCalculator.calculateSubnet(ip, mask);
}

function calculateFromNetworkID(networkID, cidr) {
    return SubnetCalculator.calculateFromNetworkID(networkID, cidr);
}

function createSubnets(networkID, cidr, numSubnets) {
    return SubnetCalculator.createSubnets(networkID, cidr, numSubnets);
}

function calculateVLSM(baseNetwork, baseCIDR, requirements) {
    return SubnetCalculator.calculateVLSM(baseNetwork, baseCIDR, requirements);
}

function compareSubnets(ip, cidrValues) {
    return SubnetCalculator.compareSubnets(ip, cidrValues);
}

function getIPInfo(ip) {
    return SubnetCalculator.getIPInfo(ip);
}

function exportToCSV(data) {
    return SubnetCalculator.exportToCSV(data);
}

function exportToJSON(data) {
    return SubnetCalculator.exportToJSON(data);
}

function isValidSubnetMask(mask) {
    return SubnetCalculator.isValidSubnetMask(mask);
}

function isSameSubnet(ip1, ip2, mask) {
    return SubnetCalculator.isSameSubnet(ip1, ip2, mask);
}

function getNextNetwork(currentNetwork, cidr) {
    return SubnetCalculator.getNextNetwork(currentNetwork, cidr);
}

function getCompleteSubnetInfo(ip, mask) {
    return SubnetCalculator.getCompleteSubnetInfo(ip, mask);
}

// Export for use in Node.js or ES6 modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubnetCalculator;
}
