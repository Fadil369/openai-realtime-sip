# BrainSAIT Twilio SIP Network Configuration

## Overview
This document provides complete networking information for connecting BrainSAIT infrastructure to Twilio's SIP trunking service.

**Twilio SIP Trunk**: `fadil369siptrunk`  
**Domain**: `brainsait.pstn`

## Localized SIP Domain URIs

Connect to the geographic region closest to your infrastructure:

### North America
| Region | SIP Domain URI |
|--------|----------------|
| **Virginia (Primary)** | `brainsait.pstn.ashburn.twilio.com` |
| **Oregon (Backup)** | `brainsait.pstn.umatilla.twilio.com` |

### Europe
| Region | SIP Domain URI |
|--------|----------------|
| **Dublin** | `brainsait.pstn.dublin.twilio.com` |
| **Frankfurt** | `brainsait.pstn.frankfurt.twilio.com` |

### South America
| Region | SIP Domain URI |
|--------|----------------|
| **São Paulo** | `brainsait.pstn.sao-paulo.twilio.com` |

### Asia Pacific
| Region | SIP Domain URI |
|--------|----------------|
| **Singapore** | `brainsait.pstn.singapore.twilio.com` |
| **Tokyo** | `brainsait.pstn.tokyo.twilio.com` |
| **Sydney** | `brainsait.pstn.sydney.twilio.com` |

## Firewall Configuration

### Required Ports

#### SIP Signaling
- **UDP/TCP**: Port `5060`
- **TLS**: Port `5061`

#### RTP Media
- **UDP**: Ports `10000-60000`

### IP Address Allowlist

#### Signaling IPs (Ports 5060/5061)

**North America - Virginia**
```
54.172.60.0
54.172.60.1
54.172.60.2
54.172.60.3
```

**North America - Oregon**
```
54.244.51.0
54.244.51.1
54.244.51.2
54.244.51.3
```

**Europe - Ireland**
```
54.171.127.192
54.171.127.193
54.171.127.194
54.171.127.195
```

**Europe - Frankfurt**
```
35.156.191.128
35.156.191.129
35.156.191.130
35.156.191.131
```

**Asia Pacific - Tokyo**
```
54.65.63.192
54.65.63.193
54.65.63.194
54.65.63.195
```

**Asia Pacific - Singapore**
```
54.169.127.128
54.169.127.129
54.169.127.130
54.169.127.131
```

**Asia Pacific - Sydney**
```
54.252.254.64
54.252.254.65
54.252.254.66
54.252.254.67
```

**South America - São Paulo**
```
177.71.206.192
177.71.206.193
177.71.206.194
177.71.206.195
```

#### Media IPs (Ports 10000-60000)

**Global**
```
168.86.128.0/18
```

## Interconnect Configuration

### Termination URIs

**North America**
- Ashburn, VA: `yourdomain.pstn.ashburn-ix.twilio.com`
- San Jose, CA: `yourdomain.pstn.san-jose-ix.twilio.com`

**Europe**
- London, UK: `yourdomain.pstn.london-ix.twilio.com`
- Frankfurt, Germany: `yourdomain.pstn.frankfurt-ix.twilio.com`

**Asia Pacific**
- Singapore: `yourdomain.pstn.singapore-ix.twilio.com`
- Tokyo, Japan: `yourdomain.pstn.tokyo-ix.twilio.com`
- Sydney, Australia: `yourdomain.pstn.sydney-ix.twilio.com`

### Interconnect IP Allowlist

#### Signaling IPs (Ports 5060/5061)

**North America - Virginia Interconnect**
```
208.78.112.64
208.78.112.65
208.78.112.66
```

**North America - Oregon Interconnect**
```
67.213.136.64
67.213.136.65
67.213.136.66
```

**Europe - London Interconnect**
```
185.187.132.68
185.187.132.69
185.187.132.70
```

**Europe - Frankfurt Interconnect**
```
185.194.136.64
185.194.136.65
185.194.136.66
```

**Asia Pacific - Singapore Interconnect**
```
103.75.151.68
103.75.151.69
103.75.151.70
```

#### Media IPs (Ports 10000-60000)

**Global (Starting 2/21/2024)**
```
168.86.128.0/18
```

**Regional Ranges**
```
North America Virginia: 208.78.112.64/26
North America Oregon:   67.213.136.64/26
Europe London:          185.187.132.64/26
Europe Frankfurt:       185.194.136.64/26
```

## Firewall Rules Examples

### Linux iptables

```bash
# SIP Signaling - UDP/TCP Port 5060
iptables -A INPUT -p udp --dport 5060 -s 54.172.60.0/30 -j ACCEPT
iptables -A INPUT -p tcp --dport 5060 -s 54.172.60.0/30 -j ACCEPT

# SIP Signaling - TLS Port 5061
iptables -A INPUT -p tcp --dport 5061 -s 54.172.60.0/30 -j ACCEPT

# RTP Media - UDP Ports 10000-60000
iptables -A INPUT -p udp --dport 10000:60000 -s 168.86.128.0/18 -j ACCEPT

# Allow all Twilio regions (example for Virginia)
for IP in 54.172.60.0 54.172.60.1 54.172.60.2 54.172.60.3; do
    iptables -A INPUT -p udp --dport 5060 -s $IP -j ACCEPT
    iptables -A INPUT -p tcp --dport 5060 -s $IP -j ACCEPT
    iptables -A INPUT -p tcp --dport 5061 -s $IP -j ACCEPT
done

# Global media range
iptables -A INPUT -p udp --dport 10000:60000 -s 168.86.128.0/18 -j ACCEPT
```

### AWS Security Group

```json
{
  "IpPermissions": [
    {
      "IpProtocol": "udp",
      "FromPort": 5060,
      "ToPort": 5060,
      "IpRanges": [
        {"CidrIp": "54.172.60.0/30", "Description": "Twilio SIP Signaling US-VA"},
        {"CidrIp": "54.244.51.0/30", "Description": "Twilio SIP Signaling US-OR"}
      ]
    },
    {
      "IpProtocol": "tcp",
      "FromPort": 5060,
      "ToPort": 5061,
      "IpRanges": [
        {"CidrIp": "54.172.60.0/30", "Description": "Twilio SIP Signaling US-VA"},
        {"CidrIp": "54.244.51.0/30", "Description": "Twilio SIP Signaling US-OR"}
      ]
    },
    {
      "IpProtocol": "udp",
      "FromPort": 10000,
      "ToPort": 60000,
      "IpRanges": [
        {"CidrIp": "168.86.128.0/18", "Description": "Twilio RTP Media Global"}
      ]
    }
  ]
}
```

### Docker Compose

```yaml
services:
  brainsait-sip:
    image: brainsait/realtime-sip:latest
    ports:
      - "3000:3000"      # HTTP/WebSocket
      - "5060:5060/udp"  # SIP UDP
      - "5060:5060/tcp"  # SIP TCP
      - "5061:5061/tcp"  # SIP TLS
      - "10000-60000:10000-60000/udp"  # RTP Media
    environment:
      - TWILIO_SIP_DOMAIN=brainsait.pstn.ashburn.twilio.com
```

## Network Testing

### Test SIP Connectivity

```bash
# Test SIP reachability (Virginia)
nc -vz brainsait.pstn.ashburn.twilio.com 5060

# Test TLS port
openssl s_client -connect brainsait.pstn.ashburn.twilio.com:5061

# Test from specific interface
nc -vz -s YOUR_IP brainsait.pstn.ashburn.twilio.com 5060
```

### Test RTP Media

```bash
# Check UDP port range is open
nc -vzu 168.86.128.1 10000

# Test from your server
echo "test" | nc -u 168.86.128.1 20000
```

### Verify Firewall Rules

```bash
# Check if Twilio IPs are allowed
iptables -L -n -v | grep 54.172.60

# Test connectivity from Twilio IP (simulate)
telnet brainsait.pstn.ashburn.twilio.com 5060
```

## Recommended Configuration for Saudi Arabia

For optimal performance with Saudi phone `+966510010991`:

### Primary Path
- **Region**: Europe Frankfurt (closest to Middle East)
- **SIP Domain**: `brainsait.pstn.frankfurt.twilio.com`
- **Signaling IPs**: `35.156.191.128/30`

### Backup Path
- **Region**: Asia Pacific Singapore
- **SIP Domain**: `brainsait.pstn.singapore.twilio.com`
- **Signaling IPs**: `54.169.127.128/30`

### Configuration

```bash
# In .env
TWILIO_SIP_DOMAIN_PRIMARY=brainsait.pstn.frankfurt.twilio.com
TWILIO_SIP_DOMAIN_BACKUP=brainsait.pstn.singapore.twilio.com

# Firewall allowlist
# Frankfurt signaling
35.156.191.128
35.156.191.129
35.156.191.130
35.156.191.131

# Singapore signaling (backup)
54.169.127.128
54.169.127.129
54.169.127.130
54.169.127.131

# Global media (required for both)
168.86.128.0/18
```

## High Availability Setup

For production deployments:

1. **Allowlist ALL regions** - Ensures failover works
2. **Use multiple SIP domains** - Configure primary + backup
3. **Monitor connectivity** - Set up health checks
4. **Load balancing** - Distribute across regions

### Multi-Region Configuration

```javascript
// src/config/twilio-regions.js
const TWILIO_REGIONS = {
  primary: 'brainsait.pstn.frankfurt.twilio.com',
  backup: [
    'brainsait.pstn.singapore.twilio.com',
    'brainsait.pstn.dublin.twilio.com',
    'brainsait.pstn.ashburn.twilio.com'
  ]
};
```

## Security Best Practices

1. **Allowlist Only Twilio IPs** - Don't open ports to 0.0.0.0/0
2. **Use TLS for Signaling** - Port 5061 instead of 5060
3. **Rate Limiting** - Implement per-IP rate limits
4. **DDoS Protection** - Use CloudFlare or AWS Shield
5. **Network Segmentation** - Isolate SIP infrastructure
6. **Monitor Traffic** - Set up alerts for unusual patterns

## Troubleshooting

### Can't Receive Calls

**Check:**
1. Firewall allows Twilio signaling IPs (port 5060/5061)
2. SIP domain is reachable: `nc -vz brainsait.pstn.ashburn.twilio.com 5060`
3. Webhook URL is correct in Twilio console
4. Server is listening on port 3000

### No Audio / One-Way Audio

**Check:**
1. RTP media ports 10000-60000 are open (UDP)
2. Firewall allows `168.86.128.0/18`
3. NAT traversal is configured
4. Audio codec compatibility (G.711 μ-law)

### High Latency

**Check:**
1. Using closest geographic region
2. Network path to Twilio (traceroute)
3. Server CPU/memory usage
4. Audio buffer sizes

### SIP Registration Fails

**Check:**
1. Credentials are correct
2. SIP domain matches trunk configuration
3. Firewall allows outbound 5060/5061
4. DNS resolves SIP domain correctly

## Support

- **Twilio Support**: https://support.twilio.com
- **Network Status**: https://status.twilio.com
- **BrainSAIT Docs**: See `TWILIO_SETUP.md`

---

**BrainSAIT Healthcare Technology**  
Network Infrastructure for Saudi Arabic Voice AI  
OID: `1.3.6.1.4.1.61026`

**Last Updated**: 2025-11-16  
**Trunk**: fadil369siptrunk  
**Phone**: +13204337755 → +966510010991
