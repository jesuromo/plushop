variable "name" {
  description = "Name shared by the bucket, the distribution and the policies"
  type        = string
}

variable "api_region" {
  description = "Region of the API: the page may call https://*.execute-api.<region>.amazonaws.com"
  type        = string
}

variable "gateway_origin" {
  description = "Origin of the payment gateway (scheme and host, no path): the browser sends the card to it"
  type        = string
}
